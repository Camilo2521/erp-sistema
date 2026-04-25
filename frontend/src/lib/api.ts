import axios from 'axios';

/**
 * Cliente HTTP.
 * - withCredentials: true envía la cookie HttpOnly access_token automáticamente.
 * - El token JWT ya NO se gestiona en localStorage.
 * - Solo se guarda en localStorage el perfil de usuario (no sensible).
 */
const api = axios.create({
  baseURL: '/api',
  withCredentials: true, // necesario para enviar/recibir cookies cross-origin
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      clearSession();
      window.location.href = '/login';
    }
    return Promise.reject(err);
  },
);

// ── Perfil de usuario (no sensible, se guarda en localStorage) ──

export const getUser = (): { id: number; email: string; role?: { name: string } } | null => {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('erp_user');
  return raw ? JSON.parse(raw) : null;
};

export const setSession = (user: object) => {
  localStorage.setItem('erp_user', JSON.stringify(user));
  window.dispatchEvent(new Event('erp:auth-change'));
};

export const clearSession = () => {
  localStorage.removeItem('erp_user');
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('erp:auth-change'));
};

export default api;
