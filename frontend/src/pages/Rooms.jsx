import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useToast } from '../components/Toast';

export default function Rooms() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();
  const [rooms, setRooms] = useState([]);
  const [meta, setMeta] = useState({ page: 1, perPage: 10, total: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [capacity, setCapacity] = useState(searchParams.get('capacity') || '');
  const page = parseInt(searchParams.get('page') || '1', 10);

  useEffect(() => {
    const params = { page, perPage: 10 };
    if (searchParams.get('search')) params.search = searchParams.get('search');
    if (searchParams.get('capacity')) params.capacity = searchParams.get('capacity');
    setLoading(true);
    api.rooms(params)
      .then((res) => {
        setRooms(res.data);
        setMeta(res.meta);
      })
      .catch((err) => toast(err.message || 'Ошибка загрузки', 'error'))
      .finally(() => setLoading(false));
  }, [searchParams, page]);

  const applyFilters = (e) => {
    e.preventDefault();
    const next = {};
    if (search.trim()) next.search = search.trim();
    if (capacity) next.capacity = capacity;
    next.page = '1';
    setSearchParams(next);
  };

  const goToPage = (p) => {
    const next = Object.fromEntries(searchParams);
    next.page = String(p);
    setSearchParams(next);
  };

  const totalPages = Math.max(1, Math.ceil(meta.total / meta.perPage));

  return (
    <>
      <h1 className="page-title">Переговорные комнаты</h1>
      <form className="filters" onSubmit={applyFilters}>
        <div className="field">
          <label htmlFor="search">Поиск по названию</label>
          <input
            id="search" type="text" value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Например, Альфа"
          />
        </div>
        <div className="field">
          <label htmlFor="capacity">Вместимость от</label>
          <input
            id="capacity" type="number" min="1" value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
          />
        </div>
        <button className="btn" type="submit">Применить</button>
      </form>

      {loading ? (
        <div className="loading">Загрузка...</div>
      ) : rooms.length === 0 ? (
        <div className="empty">Комнаты не найдены</div>
      ) : (
        <>
          <div className="grid">
            {rooms.map((room) => (
              <Link
                key={room.id}
                to={`/rooms/${room.id}`}
                className="card"
                style={{ color: 'inherit', textDecoration: 'none' }}
              >
                <h3 style={{ margin: '0 0 8px' }}>{room.name}</h3>
                <p className="muted" style={{ margin: '0 0 8px' }}>
                  Вместимость: {room.capacity} чел.
                </p>
                {room.description && (
                  <p style={{ margin: 0, fontSize: 14 }}>{room.description}</p>
                )}
              </Link>
            ))}
          </div>
          {totalPages > 1 && (
            <div className="pagination">
              <button
                className="btn secondary small"
                disabled={page <= 1}
                onClick={() => goToPage(page - 1)}
              >
                ← Назад
              </button>
              <span className="muted">Стр. {page} из {totalPages}</span>
              <button
                className="btn secondary small"
                disabled={page >= totalPages}
                onClick={() => goToPage(page + 1)}
              >
                Вперёд →
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
