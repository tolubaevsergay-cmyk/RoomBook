import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { useToast } from '../components/Toast';

function toLocalInput(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function RoomDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(() => {
    const start = new Date(Date.now() + 3600_000);
    const end = new Date(Date.now() + 7200_000);
    return {
      start_time: toLocalInput(start),
      end_time: toLocalInput(end),
      purpose: '',
    };
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.room(id)
      .then((res) => setRoom(res.data))
      .catch((err) => toast(err.message || 'Комната не найдена', 'error'))
      .finally(() => setLoading(false));
  }, [id]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    const start = new Date(form.start_time);
    const end = new Date(form.end_time);
    if (Number.isNaN(start.getTime())) errs.start_time = 'Некорректное время';
    if (Number.isNaN(end.getTime())) errs.end_time = 'Некорректное время';
    if (!errs.start_time && !errs.end_time && end <= start) {
      errs.end_time = 'Окончание должно быть позже начала';
    }
    if (!errs.start_time && start < new Date()) {
      errs.start_time = 'Нельзя бронировать в прошлом';
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      await api.createBooking({
        room_id: Number(id),
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        purpose: form.purpose || null,
      });
      toast('Бронь создана', 'success');
      navigate('/bookings');
    } catch (err) {
      if (err.fields) setErrors(err.fields);
      toast(err.message || 'Ошибка бронирования', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="loading">Загрузка...</div>;
  if (!room) return <div className="empty">Комната не найдена</div>;

  return (
    <>
      <h1 className="page-title">{room.name}</h1>
      <div className="card" style={{ marginBottom: 24 }}>
        <p><strong>Вместимость:</strong> {room.capacity} чел.</p>
        {room.description && <p>{room.description}</p>}
      </div>

      {user ? (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Забронировать</h2>
          <form className="form" onSubmit={onSubmit} noValidate>
            <div className="field">
              <label htmlFor="start_time">Начало</label>
              <input
                id="start_time" name="start_time" type="datetime-local"
                value={form.start_time} onChange={onChange}
                className={errors.start_time ? 'invalid' : ''}
              />
              {errors.start_time && <span className="error">{errors.start_time}</span>}
            </div>
            <div className="field">
              <label htmlFor="end_time">Окончание</label>
              <input
                id="end_time" name="end_time" type="datetime-local"
                value={form.end_time} onChange={onChange}
                className={errors.end_time ? 'invalid' : ''}
              />
              {errors.end_time && <span className="error">{errors.end_time}</span>}
            </div>
            <div className="field">
              <label htmlFor="purpose">Цель (необязательно)</label>
              <input
                id="purpose" name="purpose" type="text"
                value={form.purpose} onChange={onChange}
              />
            </div>
            <button className="btn" type="submit" disabled={busy}>
              {busy ? 'Отправка...' : 'Забронировать'}
            </button>
          </form>
        </div>
      ) : (
        <div className="card">
          <p>Чтобы забронировать комнату, <a href="/login">войдите</a> или <a href="/register">зарегистрируйтесь</a>.</p>
        </div>
      )}
    </>
  );
}
