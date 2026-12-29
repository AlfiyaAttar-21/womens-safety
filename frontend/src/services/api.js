
import axios from "axios";

const defaultBaseUrl =
  typeof window !== "undefined" &&
  window.location.hostname === "womens-safety-1-zlzi.onrender.com"
    ? "https://womens-safety-zczy.onrender.com/api"
    : "/api";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || defaultBaseUrl,
});

const TOKEN_KEY = "safeherAccessToken";

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);

  if (token && token !== "undefined" && token !== "null") {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || "";

    const isAuthCall = url.includes("/users/");
    const isPublicTrackingCall = url.includes("/tracking/public/");

    if (
      error.response?.status === 401 &&
      !isAuthCall &&
      !isPublicTrackingCall
    ) {
      [
        "safeherAccessToken",
        "safeherRefreshToken",
        "safeherUserId",
        "safeherUserName",
        "safeherPhoneNumber",
        "safeherEmail",
      ].forEach((key) => {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      });

      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  }
);

export default api;
