import { useEffect, useState } from 'react';
import { api } from '../api';
import { useToast } from '../components/Toast';

const formatDate = (iso) => new Date(iso).toLocaleString('ru-RU');

export default function Bookings() {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');

  const load = () => {
    setLoading(true);
    const params = { perPage: 50 };
    if (status) params.status = status;
    api.bookings(params)
      .then((res) => setBookings(res.data))
      .catch((err) => toast(err.message || 'Ошибка загрузки', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [status]);

  const cancel = async (id) => {
    if (!window.confirm('Отменить бронь?')) return;
    try {
      await api.cancelBooking(id);
      toast('Бронь отменена', 'success');
      load();
    } catch (err) {
      toast(err.message || 'Ошибка отмены', 'error');
    }
  };

  return (
    <>
      <h1 className="page-title">Мои брони</h1>
      <div className="filters">
        <div className="field">
          <label htmlFor="status">Статус</label>
          <select id="status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Все</option>
            <option value="active">Активные</option>
            <option value="cancelled">Отменённые</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading">Загрузка...</div>
      ) : bookings.length === 0 ? (
        <div className="empty">Броней нет</div>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Комната</th>
              <th>Начало</th>
              <th>Окончание</th>
              <th>Статус</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b.id}>
                <td data-label="Комната">{b.room_name}</td>
                <td data-label="Начало">{formatDate(b.start_time)}</td>
                <td data-label="Окончание">{formatDate(b.end_time)}</td>
                <td data-label="Статус">
                  <span className={`badge ${b.status}`}>
                    {b.status === 'active' ? 'активна' : 'отменена'}
                  </span>
                </td>
                <td data-label="">
                  {b.status === 'active' && (
                    <button className="btn danger small" onClick={() => cancel(b.id)}>
                      Отменить
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
