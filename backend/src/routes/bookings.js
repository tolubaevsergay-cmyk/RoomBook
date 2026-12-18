import { Router } from 'express';
import { query, pool } from '../db.js';
import { authRequired } from '../middleware/auth.js';
import { validateBooking } from '../utils/validate.js';

const router = Router();
router.use(authRequired);

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const perPage = Math.min(50, Math.max(1, parseInt(req.query.perPage) || 10));
    const params = [];
    const where = [];

    if (req.user.role !== 'admin') {
      params.push(req.user.id);
      where.push(`b.user_id = $${params.length}`);
    }
    if (req.query.status) {
      params.push(req.query.status);
      where.push(`b.status = $${params.length}`);
    }
    if (req.query.roomId) {
      params.push(Number(req.query.roomId));
      where.push(`b.room_id = $${params.length}`);
    }
    if (req.query.date) {
      params.push(`${req.query.date}T00:00:00Z`, `${req.query.date}T23:59:59Z`);
      where.push(`b.start_time < $${params.length} AND b.end_time > $${params.length - 1}`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const totalRes = await query(
      `SELECT COUNT(*) FROM bookings b ${whereSql}`,
      params
    );
    const total = Number(totalRes.rows[0].count);
    params.push(perPage, (page - 1) * perPage);
    const { rows } = await query(
      `SELECT b.*, r.name AS room_name, u.email AS user_email
       FROM bookings b
       JOIN rooms r ON r.id = b.room_id
       JOIN users u ON u.id = b.user_id
       ${whereSql}
       ORDER BY b.start_time DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    res.json({ data: rows, meta: { page, perPage, total } });
  } catch (e) {
    next(e);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT b.*, r.name AS room_name, u.email AS user_email
       FROM bookings b
       JOIN rooms r ON r.id = b.room_id
       JOIN users u ON u.id = b.user_id
       WHERE b.id = $1`,
      [req.params.id]
    );
    const booking = rows[0];
    if (!booking) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Бронь не найдена' } });
    }
    if (req.user.role !== 'admin' && booking.user_id !== req.user.id) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Доступ запрещён' } });
    }
    res.json({ data: booking });
  } catch (e) {
    next(e);
  }
});

router.post('/', async (req, res, next) => {
  const client = await pool.connect();
  try {
    const fields = validateBooking(req.body);
    if (Object.keys(fields).length) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Проверьте поля', fields },
      });
    }
    const { room_id, start_time, end_time, purpose = null } = req.body;
    await client.query('BEGIN');

    const room = await client.query('SELECT id FROM rooms WHERE id = $1 AND is_active = true', [room_id]);
    if (!room.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Комната не найдена' } });
    }

    const conflict = await client.query(
      `SELECT 1 FROM bookings
       WHERE room_id = $1 AND status = 'active'
         AND start_time < $3 AND end_time > $2
       FOR UPDATE`,
      [room_id, start_time, end_time]
    );
    if (conflict.rowCount) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        error: { code: 'CONFLICT', message: 'Это время уже занято' },
      });
    }

    const { rows } = await client.query(
      `INSERT INTO bookings (user_id, room_id, start_time, end_time, purpose)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.user.id, room_id, start_time, end_time, purpose]
    );
    await client.query('COMMIT');
    res.status(201).json({ data: rows[0] });
  } catch (e) {
    await client.query('ROLLBACK');
    next(e);
  } finally {
    client.release();
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { rows: existing } = await query('SELECT * FROM bookings WHERE id = $1', [req.params.id]);
    const booking = existing[0];
    if (!booking) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Бронь не найдена' } });
    }
    if (req.user.role !== 'admin' && booking.user_id !== req.user.id) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Доступ запрещён' } });
    }
    const fields = validateBooking({ ...booking, ...req.body, room_id: req.body.room_id ?? booking.room_id });
    if (Object.keys(fields).length) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Проверьте поля', fields },
      });
    }
    const { start_time, end_time, purpose, room_id, status } = {
      ...booking,
      ...req.body,
    };
    const { rows } = await query(
      `UPDATE bookings SET start_time=$1, end_time=$2, purpose=$3, room_id=$4, status=$5
       WHERE id=$6 RETURNING *`,
      [start_time, end_time, purpose, room_id, status, req.params.id]
    );
    res.json({ data: rows[0] });
  } catch (e) {
    next(e);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const { rows: existing } = await query('SELECT * FROM bookings WHERE id = $1', [req.params.id]);
    const booking = existing[0];
    if (!booking) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Бронь не найдена' } });
    }
    if (req.user.role !== 'admin' && booking.user_id !== req.user.id) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Доступ запрещён' } });
    }
    await query("UPDATE bookings SET status = 'cancelled' WHERE id = $1", [req.params.id]);
    res.status(204).end();
  } catch (e) {
    next(e);
  }
});

export default router;
