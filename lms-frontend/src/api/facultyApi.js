import axiosInstance from "./axiosInstance";

export const getFaculty = async (params) => (await axiosInstance.get("/faculty/faculty", { params })).data;
export const getFacultyMember = async (id) => (await axiosInstance.get(`/faculty/faculty/${id}`)).data;
export const createFaculty = async (faculty) => (await axiosInstance.post("/faculty/faculty", faculty)).data;
export const updateFaculty = async (id, faculty) => (await axiosInstance.put(`/faculty/faculty/${id}`, faculty)).data;
export const updateMyFacultyProfile = async (faculty) => (await axiosInstance.put("/faculty/faculty/me", faculty)).data;
export const deleteFaculty = async (id) => (await axiosInstance.delete(`/faculty/faculty/${id}`)).data;
