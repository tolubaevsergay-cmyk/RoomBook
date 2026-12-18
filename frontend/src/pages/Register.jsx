import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { useToast } from '../components/Toast';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    const errs = {};
    if (!EMAIL_RE.test(form.email)) errs.email = 'Некорректный формат email';
    if (form.password.length < 8) errs.password = 'Пароль должен быть не менее 8 символов';
    return errs;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      await register(form.email, form.password);
      toast('Регистрация выполнена', 'success');
      navigate('/rooms');
    } catch (err) {
      if (err.fields) setErrors(err.fields);
      toast(err.message || 'Ошибка регистрации', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card" style={{ maxWidth: 420, margin: '40px auto' }}>
      <h1 className="page-title" style={{ marginTop: 0 }}>Регистрация</h1>
      <form className="form" onSubmit={onSubmit} noValidate>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email" name="email" type="email" value={form.email}
            onChange={onChange} className={errors.email ? 'invalid' : ''}
            autoComplete="email"
          />
          {errors.email && <span className="error">{errors.email}</span>}
        </div>
        <div className="field">
          <label htmlFor="password">Пароль (минимум 8 символов)</label>
          <input
            id="password" name="password" type="password" value={form.password}
            onChange={onChange} className={errors.password ? 'invalid' : ''}
            autoComplete="new-password"
          />
          {errors.password && <span className="error">{errors.password}</span>}
        </div>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Регистрация...' : 'Зарегистрироваться'}
        </button>
        <p className="muted">
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </p>
      </form>
    </div>
  );
}
