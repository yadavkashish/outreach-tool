const API = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

export async function api(path, options = {}) {
  const { timeoutMs = 10000, ...requestOptions } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${API}${path}`, {
      credentials: 'include',
      signal: controller.signal,
      headers: requestOptions.body instanceof FormData ? (requestOptions.headers || {}) : { 'Content-Type': 'application/json', ...(requestOptions.headers || {}) },
      ...requestOptions,
    });
    const data = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) throw new Error(data?.error || `Request failed (${response.status})`);
    return data;
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('The Relay server did not respond in time. Check the API and database connection, then retry.');
    throw error;
  } finally { clearTimeout(timeout); }
}
