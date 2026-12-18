import { useEffect, useState } from 'react';
import { api } from '../api';
import { useToast } from '../components/Toast';

const emptyForm = { name: '', capacity: '', description: '' };

export default function AdminRooms() {
  const toast = useToast();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    api.rooms({ perPage: 50 })
      .then((res) => setRooms(res.data))
      .catch((err) => toast(err.message || 'Ошибка загрузки', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (room) => {
    setEditing(room);
    setForm({
      name: room.name,
      capacity: String(room.capacity),
      description: room.description || '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Название обязательно';
    if (!Number.isInteger(Number(form.capacity)) || Number(form.capacity) <= 0) {
      errs.capacity = 'Вместимость — положительное целое';
    }
    return errs;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    const payload = {
      name: form.name.trim(),
      capacity: Number(form.capacity),
      description: form.description.trim() || null,
    };
    try {
      if (editing) {
        await api.updateRoom(editing.id, payload);
        toast('Комната обновлена', 'success');
      } else {
        await api.createRoom(payload);
        toast('Комната создана', 'success');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      if (err.fields) setErrors(err.fields);
      toast(err.message || 'Ошибка сохранения', 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (room) => {
    if (!window.confirm(`Удалить комнату «${room.name}»?`)) return;
    try {
      await api.deleteRoom(room.id);
      toast('Комната удалена', 'success');
      load();
    } catch (err) {
      toast(err.message || 'Ошибка удаления', 'error');
    }
  };

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 className="page-title">Управление комнатами</h1>
        <button className="btn" onClick={openCreate}>+ Добавить</button>
      </div>

      {loading ? (
        <div className="loading">Загрузка...</div>
      ) : rooms.length === 0 ? (
        <div className="empty">Комнат пока нет</div>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Название</th>
              <th>Вместимость</th>
              <th>Описание</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rooms.map((r) => (
              <tr key={r.id}>
                <td data-label="ID">{r.id}</td>
                <td data-label="Название">{r.name}</td>
                <td data-label="Вместимость">{r.capacity}</td>
                <td data-label="Описание">{r.description || '—'}</td>
                <td data-label="">
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn secondary small" onClick={() => openEdit(r)}>
                      Изменить
                    </button>
                    <button className="btn danger small" onClick={() => remove(r)}>
                      Удалить
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => !busy && setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>
              {editing ? 'Редактировать комнату' : 'Новая комната'}
            </h2>
            <form className="form" onSubmit={onSubmit} noValidate>
              <div className="field">
                <label htmlFor="name">Название</label>
                <input
                  id="name" name="name" type="text" value={form.name}
                  onChange={onChange} className={errors.name ? 'invalid' : ''}
                />
                {errors.name && <span className="error">{errors.name}</span>}
              </div>
              <div className="field">
                <label htmlFor="capacity">Вместимость</label>
                <input
                  id="capacity" name="capacity" type="number" min="1"
                  value={form.capacity} onChange={onChange}
                  className={errors.capacity ? 'invalid' : ''}
                />
                {errors.capacity && <span className="error">{errors.capacity}</span>}
              </div>
              <div className="field">
                <label htmlFor="description">Описание</label>
                <textarea
                  id="description" name="description" rows="3"
                  value={form.description} onChange={onChange}
                />
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button
                  type="button" className="btn secondary"
                  onClick={() => setModalOpen(false)} disabled={busy}
                >
                  Отмена
                </button>
                <button type="submit" className="btn" disabled={busy}>
                  {busy ? 'Сохранение...' : 'Сохранить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}