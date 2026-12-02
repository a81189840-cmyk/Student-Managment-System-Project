import axiosInstance from "./axiosInstance";

export const getStudents = async (params) => (await axiosInstance.get("/students", { params })).data;
export const getStudent = async (id) => (await axiosInstance.get(`/students/${id}`)).data;
export const createStudent = async (student) => (await axiosInstance.post("/students", student)).data;
export const updateStudent = async (id, student) => (await axiosInstance.put(`/students/${id}`, student)).data;
export const updateMyStudentProfile = async (student) => (await axiosInstance.put("/students/me", student)).data;
export const deleteStudent = async (id) => (await axiosInstance.delete(`/students/${id}`)).data;
