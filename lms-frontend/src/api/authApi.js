import axiosInstance from "./axiosInstance";

export const loginUser = async (userData) => {
    const response = await axiosInstance.post("/auth/login", userData);
    return response.data;
};

export const registerUser = async (userData) => {
    const response = await axiosInstance.post("/auth/register", userData);
    return response.data;
};

export const getCurrentUser = async () => {
    const response = await axiosInstance.get("/auth/me");
    return response.data;
};

export const updateCurrentUser = async (userData) => {
    const response = await axiosInstance.put("/auth/me", userData);
    return response.data;
};

export const changePassword = async (passwordData) => {
    const response = await axiosInstance.put("/auth/change-password", passwordData);
    return response.data;
};
