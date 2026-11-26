import axios from "axios";

const api = axios.create({
  baseURL: "/api",
});

// Attach the JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token"); // change to your real key name
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;

/*
  USAGE (in your contacts page):

  import api from "../api";

  const res = await api.get("/contacts");
  await api.post("/contacts", { name, phoneNumber });

  Use `api` for every backend call, not plain `axios`.
*/
