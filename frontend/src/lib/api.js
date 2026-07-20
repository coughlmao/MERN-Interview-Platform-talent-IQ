export const API_BASE = import.meta.env.VITE_API_BASE_URL;

export const fetchApi = (url, options = {}) =>
  fetch(`${API_BASE}${url}`, {
    credentials: "include",
    ...options,
  });
