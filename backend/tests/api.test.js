import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db.js';

const app = createApp();
let adminToken, userToken, roomId, bookingId;

beforeAll(async () => {
  await pool.query('DELETE FROM bookings');
  await pool.query('DELETE FROM rooms');
  await pool.query('DELETE FROM users');

  const bcrypt = await import('bcryptjs');
  const hash = await bcrypt.default.hash('admin12345', 10);
  await pool.query(
    "INSERT INTO users (email, password_hash, role) VALUES ($1,$2,'admin')",
    ['admin@test.com', hash]
  );

  const adminLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@test.com', password: 'admin12345' });
  adminToken = adminLogin.body.data.token;

  const userReg = await request(app)
    .post('/api/auth/register')
    .send({ email: 'user@test.com', password: 'user12345' });
  userToken = userReg.body.data.token;
});

afterAll(async () => {
  await pool.end();
});

describe('Auth', () => {
  it('регистрация с некорректным email возвращает 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'bad', password: '12345678' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('логин с неверным паролем возвращает 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'user@test.com', password: 'wrong' });
    expect(res.status).toBe(401);
  });
});

describe('Rooms', () => {
  it('админ создаёт комнату', async () => {
    const res = await request(app)
      .post('/api/rooms')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Альфа', capacity: 6 });
    expect(res.status).toBe(201);
    roomId = res.body.data.id;
  });

  it('пользователь не может создать комнату (403)', async () => {
    const res = await request(app)
      .post('/api/rooms')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Бета', capacity: 4 });
    expect(res.status).toBe(403);
  });

  it('список комнат с фильтром по вместимости', async () => {
    const res = await request(app).get('/api/rooms?capacity=5');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.meta.total).toBe(1);
  });
});

describe('Bookings', () => {
  it('пользователь создаёт бронь', async () => {
    const start = new Date(Date.now() + 3600_000).toISOString();
    const end = new Date(Date.now() + 7200_000).toISOString();
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ room_id: roomId, start_time: start, end_time: end });
    expect(res.status).toBe(201);
    bookingId = res.body.data.id;
  });

  it('пересечение броней возвращает 409', async () => {
    const start = new Date(Date.now() + 3600_000).toISOString();
    const end = new Date(Date.now() + 7200_000).toISOString();
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ room_id: roomId, start_time: start, end_time: end });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('отмена брони меняет статус на cancelled', async () => {
    const res = await request(app)
      .delete(`/api/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(204);
    const check = await request(app)
      .get(`/api/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(check.body.data.status).toBe('cancelled');
  });

  it('чужую бронь пользователь не видит (403)', async () => {
    const other = await request(app)
      .post('/api/auth/register')
      .send({ email: 'other@test.com', password: 'other12345' });
    const res = await request(app)
      .get(`/api/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${other.body.data.token}`);
    expect(res.status).toBe(403);
  });
});
