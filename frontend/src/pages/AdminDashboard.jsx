import { useEffect, useState } from 'react';
import { api } from '../api';

export default function AdminDashboard() {
  const [stats, setStats] = useState({ rooms: 0, bookings: 0, activeBookings: 0 });

  useEffect(() => {
    Promise.all([
      api.rooms({ perPage: 1 }),
      api.bookings({ perPage: 1 }),
      api.bookings({ perPage: 1, status: 'active' }),
    ]).then(([rooms, bookings, active]) => {
      setStats({
        rooms: rooms.meta.total,
        bookings: bookings.meta.total,
        activeBookings: active.meta.total,
      });
    }).catch(() => {});
  }, []);

  return (
    <>
      <h1 className="page-title">Дашборд</h1>
      <div className="grid">
        <div className="card">
          <div className="muted">Комнат</div>
          <div style={{ fontSize: 32, fontWeight: 700 }}>{stats.rooms}</div>
        </div>
        <div className="card">
          <div className="muted">Всего броней</div>
          <div style={{ fontSize: 32, fontWeight: 700 }}>{stats.bookings}</div>
        </div>
        <div className="card">
          <div className="muted">Активных броней</div>
          <div style={{ fontSize: 32, fontWeight: 700 }}>{stats.activeBookings}</div>
        </div>
      </div>
    </>
  );
}
