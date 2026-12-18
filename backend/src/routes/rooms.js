import { Router } from 'express';
import { query } from '../db.js';
import { authRequired, adminRequired } from '../middleware/auth.js';
import { validateRoom } from '../utils/validate.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const perPage = Math.min(50, Math.max(1, parseInt(req.query.perPage) || 10));
    const params = [];
    const where = ['is_active = true'];
    if (req.query.capacity) {
      params.push(Number(req.query.capacity));
      where.push(`capacity >= $${params.length}`);
    }
    if (req.query.search) {
      params.push(`%${req.query.search}%`);
      where.push(`name ILIKE $${params.length}`);
    }
    const whereSql = `WHERE ${where.join(' AND ')}`;
    const totalRes = await query(`SELECT COUNT(*) FROM rooms ${whereSql}`, params);
    const total = Number(totalRes.rows[0].count);
    params.push(perPage, (page - 1) * perPage);
    const { rows } = await query(
      `SELECT * FROM rooms ${whereSql} ORDER BY id LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    res.json({ data: rows, meta: { page, perPage, total } });
  } catch (e) {
    next(e);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM rooms WHERE id = $1', [req.params.id]);
    if (!rows[0]) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Комната не найдена' } });
    }
    res.json({ data: rows[0] });
  } catch (e) {
    next(e);
  }
});

router.get('/:id/availability', async (req, res, next) => {
  try {
    const date = req.query.date;
    if (!date) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Параметр date обязателен' },
      });
    }
    const start = new Date(`${date}T00:00:00Z`);
    const end = new Date(`${date}T23:59:59Z`);
    const { rows } = await query(
      `SELECT start_time, end_time FROM bookings
       WHERE room_id = $1 AND status = 'active'
         AND start_time < $3 AND end_time > $2
       ORDER BY start_time`,
      [req.params.id, start, end]
    );
    res.json({ data: rows });
  } catch (e) {
    next(e);
  }
});

router.post('/', authRequired, adminRequired, async (req, res, next) => {
  try {
    const fields = validateRoom(req.body);
    if (Object.keys(fields).length) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Проверьте поля', fields },
      });
    }
    const { name, capacity, description = null, image_url = null } = req.body;
    const { rows } = await query(
      `INSERT INTO rooms (name, capacity, description, image_url)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [name, capacity, description, image_url]
    );
    res.status(201).json({ data: rows[0] });
  } catch (e) {
    next(e);
  }
});

router.put('/:id', authRequired, adminRequired, async (req, res, next) => {
  try {
    const fields = validateRoom(req.body);
    if (Object.keys(fields).length) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Проверьте поля', fields },
      });
    }
    const { name, capacity, description = null, image_url = null } = req.body;
    const { rows } = await query(
      `UPDATE rooms SET name=$1, capacity=$2, description=$3, image_url=$4
       WHERE id=$5 RETURNING *`,
      [name, capacity, description, image_url, req.params.id]
    );
    if (!rows[0]) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Комната не найдена' } });
    }
    res.json({ data: rows[0] });
  } catch (e) {
    next(e);
  }
});

router.delete('/:id', authRequired, adminRequired, async (req, res, next) => {
  try {
    const { rowCount } = await query('DELETE FROM rooms WHERE id = $1', [req.params.id]);
    if (!rowCount) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Комната не найдена' } });
    }
    res.status(204).end();
  } catch (e) {
    next(e);
  }
});

export default router;
