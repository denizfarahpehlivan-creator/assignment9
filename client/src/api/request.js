const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

export async function request(path, options = {}) {
  const headers = new Headers(options.headers);

  if (options.body != null) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const data = response.status === 204 ? null : await response.json();

  if (!response.ok) {
    const error = new Error(data?.error || `Request failed: ${response.status}`);
    error.details = data?.details ?? [];
    throw error;
  }

  return { data, headers: response.headers };
}