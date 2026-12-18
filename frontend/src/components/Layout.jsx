import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';

export function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
    setOpen(false);
  };

  return (
    <>
      <header className="header">
        <div className="container header-inner">
          <Link to="/" className="logo">RoomBook</Link>
          <button
            className="burger"
            aria-label="Меню"
            onClick={() => setOpen((v) => !v)}
          >
            ☰
          </button>
          <nav className={`nav ${open ? 'open' : ''}`}>
            <NavLink to="/rooms" onClick={() => setOpen(false)}>Комнаты</NavLink>
            {user && (
              <NavLink to="/bookings" onClick={() => setOpen(false)}>Мои брони</NavLink>
            )}
            {user?.role === 'admin' && (
              <NavLink to="/admin/rooms" onClick={() => setOpen(false)}>Админ</NavLink>
            )}
            {user ? (
              <>
                <span className="muted">{user.email}</span>
                <button className="btn secondary small" onClick={handleLogout}>
                  Выйти
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" onClick={() => setOpen(false)}>Вход</NavLink>
                <NavLink to="/register" onClick={() => setOpen(false)}>Регистрация</NavLink>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}
