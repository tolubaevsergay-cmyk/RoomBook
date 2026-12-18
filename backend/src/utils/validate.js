const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegister(body) {
  const fields = {};
  if (!body.email || !EMAIL_RE.test(body.email)) {
    fields.email = 'Некорректный формат email';
  }
  if (!body.password || body.password.length < 8) {
    fields.password = 'Пароль должен быть не менее 8 символов';
  }
  return fields;
}

export function validateRoom(body) {
  const fields = {};
  if (!body.name || !body.name.trim()) fields.name = 'Название обязательно';
  if (!Number.isInteger(Number(body.capacity)) || Number(body.capacity) <= 0) {
    fields.capacity = 'Вместимость должна быть положительным целым числом';
  }
  return fields;
}

export function validateBooking(body) {
  const fields = {};
  const start = new Date(body.start_time);
  const end = new Date(body.end_time);
  if (!body.room_id) fields.room_id = 'Комната обязательна';
  if (Number.isNaN(start.getTime())) fields.start_time = 'Некорректное время начала';
  if (Number.isNaN(end.getTime())) fields.end_time = 'Некорректное время окончания';
  if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end <= start) {
    fields.end_time = 'Время окончания должно быть позже начала';
  }
  if (!Number.isNaN(start.getTime()) && start < new Date()) {
    fields.start_time = 'Нельзя бронировать в прошлом';
  }
  return fields;
}
