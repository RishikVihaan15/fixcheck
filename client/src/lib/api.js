const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000';

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const response = await fetch(url, options);

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new ApiError(error.error || 'Request failed', response.status);
  }

  return response.json();
}

export async function getNearbyIssues(lat, lng, filters = {}) {
  const params = new URLSearchParams({ lat, lng, ...filters });
  return request(`/api/issues/nearby?${params}`);
}

export async function getIssue(id) {
  return request(`/api/issues/${id}`);
}

export async function createIssue(formData, idToken) {
  const headers = {};
  if (idToken && idToken !== 'dev-token') {
    headers.Authorization = `Bearer ${idToken}`;
  }

  return request('/api/issues', {
    method: 'POST',
    headers,
    body: formData,
  });
}

export async function confirmIssue(id, idToken) {
  const headers = {};
  if (idToken && idToken !== 'dev-token') {
    headers.Authorization = `Bearer ${idToken}`;
  }

  return request(`/api/issues/${id}/confirm`, {
    method: 'POST',
    headers,
  });
}

export async function markFixed(id, idToken) {
  const headers = {};
  if (idToken && idToken !== 'dev-token') {
    headers.Authorization = `Bearer ${idToken}`;
  }

  return request(`/api/issues/${id}/mark-fixed`, {
    method: 'POST',
    headers,
  });
}

export async function voteOnFix(id, fixed, idToken) {
  const headers = { 'Content-Type': 'application/json' };
  if (idToken && idToken !== 'dev-token') {
    headers.Authorization = `Bearer ${idToken}`;
  }

  return request(`/api/issues/${id}/vote`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ fixed }),
  });
}

export async function flagIssue(id, reason, idToken) {
  const headers = { 'Content-Type': 'application/json' };
  if (idToken && idToken !== 'dev-token') {
    headers.Authorization = `Bearer ${idToken}`;
  }

  return request(`/api/issues/${id}/flag`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ reason }),
  });
}

export async function deleteIssue(id, idToken) {
  const headers = {};
  if (idToken && idToken !== 'dev-token') {
    headers.Authorization = `Bearer ${idToken}`;
  }

  return request(`/api/issues/${id}`, {
    method: 'DELETE',
    headers,
  });
}
