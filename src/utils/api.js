export const SESSION_KEY = 'mindfight_session';

export function getStoredSession() {
  const raw = window.localStorage.getItem(SESSION_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function apiRequest(path, options = {}) {
  const session = getStoredSession();

  const response = await fetch(path, {
    headers: {
      'Content-Type': 'application/json',
      ...(session?.id ? { 'x-user-id': String(session.id) } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'Сервер қатесі орын алды.');
  }

  return data;
}
