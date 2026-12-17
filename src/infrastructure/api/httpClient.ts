/** Typed HTTP JSON request helper with consistent API error normalization. */
export async function requestJson<T>(
  url: string,
  init: RequestInit = {},
  fallbackError = 'Request failed.',
): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || fallbackError);
  }
  return (await res.json()) as T;
}
