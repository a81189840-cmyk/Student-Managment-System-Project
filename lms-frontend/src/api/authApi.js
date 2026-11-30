import axiosInstance from "./axiosInstance";

// USER LOGIN
export const loginUser = async (userData) => {
    const response = await axiosInstance.post(
        "/auth/login",
        userData
    );

    return response.data;
};

export const registerUser = async (userData) => {
    const response = await axiosInstance.post("/auth/register", userData);
    return response.data;
};

// GET LOGGED-IN USER
export const getCurrentUser = async () => {
    const response = await axiosInstance.get("/auth/me");

    return response.data;
};

export const updateCurrentUser = async (userData) => {
    const response = await axiosInstance.put("/auth/me", userData);
    return response.data;
};