import axios from "axios";

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8000",
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("unineeds_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("unineeds_token");
      localStorage.removeItem("unineeds_user");
      window.dispatchEvent(new Event("unineeds:unauthorized"));
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
