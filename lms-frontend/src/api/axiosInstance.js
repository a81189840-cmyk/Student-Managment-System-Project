import axios from "axios";

const DEFAULT_API_URL = "http://localhost:5000/api";

export const resolveApiBaseUrl = (rawUrl) => {
    const trimmed = rawUrl?.trim().replace(/\/+$/, "");
    if (!trimmed) {
        return DEFAULT_API_URL;
    }
    return trimmed.endsWith("/api") ? trimmed : `${trimmed}/api`;
};

const axiosInstance = axios.create({
    baseURL: resolveApiBaseUrl(import.meta.env.VITE_API_URL),
    timeout: 15000,
    headers: {
        "Content-Type": "application/json"
    }
});

// Automatically attach JWT token
axiosInstance.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem("token");
            window.dispatchEvent(new Event("auth:unauthorized"));
        }
        return Promise.reject(error);
    }
);

export default axiosInstance;