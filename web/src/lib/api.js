export class ApiError extends Error { constructor(status, message) { super(message); this.status = status; } }

async function call(method, url, body) {
  let r;
  try {
    r = await fetch('/api' + url, { method, headers: body === undefined ? undefined : { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch { throw new ApiError(0, 'Brak połączenia z serwerem. Sprawdź sieć i spróbuj ponownie.'); }
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new ApiError(r.status, data?.error ?? `Serwer odpowiedział błędem ${r.status}.`);
  return data;
}
export const api = {
  get: (u) => call('GET', u), post: (u, b) => call('POST', u, b), put: (u, b) => call('PUT', u, b)
};
