import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../db.js';
import { validateRegister } from '../utils/validate.js';

const router = Router();

router.post('/register', async (req, res, next) => {
  try {
    const fields = validateRegister(req.body);
    if (Object.keys(fields).length) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Проверьте поля', fields },
      });
    }
    const { email, password } = req.body;
    const exists = await query('SELECT 1 FROM users WHERE email = $1', [email]);
    if (exists.rowCount) {
      return res.status(409).json({
        error: { code: 'CONFLICT', message: 'Email уже зарегистрирован' },
      });
    }
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await query(
      'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email, role',
      [email, hash]
    );
    const user = rows[0];
    const token = jwt.sign(user, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    });
    res.status(201).json({ data: { user, token } });
  } catch (e) {
    next(e);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const { rows } = await query('SELECT * FROM users WHERE email = $1', [email]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({
        error: { code: 'UNAUTHORIZED', message: 'Неверный email или пароль' },
      });
    }
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
    res.json({ data: { user: { id: user.id, email: user.email, role: user.role }, token } });
  } catch (e) {
    next(e);
  }
});

export default router;
