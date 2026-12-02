import axiosInstance from "./axiosInstance";

export const getCourses = async (params) => (await axiosInstance.get("/courses", { params })).data;
export const getCourse = async (id) => (await axiosInstance.get(`/courses/${id}`)).data;
export const createCourse = async (course) => (await axiosInstance.post("/courses", course)).data;
export const updateCourse = async (id, course) => (await axiosInstance.put(`/courses/${id}`, course)).data;
export const deleteCourse = async (id) => (await axiosInstance.delete(`/courses/${id}`)).data;
export const getAssignments = async (params) => (await axiosInstance.get("/assignments", { params })).data;
export const createAssignment = async (assignment) => (await axiosInstance.post("/assignments", assignment)).data;
export const updateAssignment = async (id, assignment) => (await axiosInstance.put(`/assignments/${id}`, assignment)).data;
export const deleteAssignment = async (id) => (await axiosInstance.delete(`/assignments/${id}`)).data;
export const getMyAssignments = getAssignments;
export const getMyEnrollments = async () => (await axiosInstance.get("/enrollments/me")).data;
export const enrollInCourse = async (courseId) => (await axiosInstance.post("/enrollments", { courseId })).data;
