import axios from "axios";

const api = axios.create({
  baseURL: "/api",
});

// Same key that Login.jsx and VerifyOTP.jsx save
const TOKEN_KEY = "safeherAccessToken";

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);

  if (token && token !== "undefined" && token !== "null") {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// If the token is missing/invalid, send the user to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || "";
    const isAuthCall = url.includes("/users/");

    if (error.response?.status === 401 && !isAuthCall) {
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