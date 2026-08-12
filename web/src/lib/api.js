async function req(url, opts = {}) {
  const r = await fetch(url, { credentials: 'same-origin', ...opts });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || `Error ${r.status}`);
  return data;
}
const json = (body) => ({ headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

export const api = {
  me: () => req('/api/auth/me'),
  loginKid: () => req('/api/auth/kid', { method: 'POST' }),
  loginParent: (pin) => req('/api/auth/parent', { method: 'POST', ...json({ pin }) }),
  logout: () => req('/api/auth/logout', { method: 'POST' }),

  trip: () => req('/api/trip/active'),
  config: () => req('/api/config'),

  submit: (id, formData) => req(`/api/activities/${id}/submit`, { method: 'POST', body: formData }),
  submissions: (estado = 'pendiente') => req(`/api/submissions?estado=${estado}`),
  approve: (id, quien) => req(`/api/submissions/${id}/approve`, { method: 'POST', ...json({ quien }) }),
  reject: (id, quien) => req(`/api/submissions/${id}/reject`, { method: 'POST', ...json({ quien }) }),

  editActivity: (id, patch) => req(`/api/activities/${id}`, { method: 'PUT', ...json(patch) }),

  createReward: (b) => req('/api/rewards', { method: 'POST', ...json(b) }),
  updateReward: (id, b) => req(`/api/rewards/${id}`, { method: 'PUT', ...json(b) }),
  deleteReward: (id) => req(`/api/rewards/${id}`, { method: 'DELETE' }),
  deliver: (id, quien) => req(`/api/rewards/${id}/deliver`, { method: 'POST', ...json({ quien }) }),
  undeliver: (id) => req(`/api/rewards/${id}/undeliver`, { method: 'POST' }),

  settings: (b) => req('/api/settings', { method: 'PUT', ...json(b) }),
  wipePhotos: () => req('/api/admin/wipe-photos', { method: 'POST' }),
  uploadAvatar: (rol, formData) => req(`/api/avatar/${rol}`, { method: 'POST', body: formData }),
};
