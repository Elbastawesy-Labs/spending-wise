import axios from "axios";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8095/api";

export const api = axios.create({
  baseURL: API_BASE,
  headers: { Accept: "application/json" },
});

// Attach the bearer token on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// On 401, drop the token and bounce to login
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);
