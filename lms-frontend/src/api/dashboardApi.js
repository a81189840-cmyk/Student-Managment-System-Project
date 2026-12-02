import axiosInstance from "./axiosInstance";
import { getAssignments, getCourses, getMyEnrollments } from "./courseApi";
import { getFaculty } from "./facultyApi";
import { getStudents } from "./studentApi";

const buildAdminFallback = async () => {
    const [studentsRes, facultyRes, coursesRes, assignmentsRes] = await Promise.all([
        getStudents(),
        getFaculty(),
        getCourses(),
        getAssignments()
    ]);

    const students = studentsRes.data || [];
    const faculty = facultyRes.data || [];
    const courses = coursesRes.data || [];
    const assignments = assignmentsRes.data || [];

    const deptMap = new Map();
    for (const s of students) {
        const key = s.department || "Unassigned";
        const current = deptMap.get(key) || { department: key, students: 0, courses: 0 };
        current.students += 1;
        deptMap.set(key, current);
    }
    for (const c of courses) {
        const key = c.department || "Unassigned";
        const current = deptMap.get(key) || { department: key, students: 0, courses: 0 };
        current.courses += 1;
        deptMap.set(key, current);
    }

    const statusCounts = { Active: 0, Inactive: 0, Graduated: 0 };
    for (const s of students) {
        if (s.status && s.status in statusCounts) statusCounts[s.status] += 1;
    }

    const recentStudents = [...students]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5);
    const recentCourses = [...courses]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5);

    const recentActivities = [
        ...recentStudents.map((s) => ({
            id: `student-${s._id}`,
            type: "student",
            title: `${s.name} registered`,
            detail: `${s.department} · Semester ${s.semester}`,
            createdAt: s.createdAt
        })),
        ...recentCourses.map((c) => ({
            id: `course-${c._id}`,
            type: "course",
            title: `${c.courseCode} · ${c.courseName} added`,
            detail: `${c.department} · ${c.credits} credits`,
            createdAt: c.createdAt
        })),
        ...assignments
            .filter((a) => a.faculty && a.course)
            .slice(0, 5)
            .map((a) => ({
                id: `assignment-${a._id}`,
                type: "assignment",
                title: `${a.faculty.name} assigned to ${a.course.courseCode}`,
                detail: a.course.courseName,
                createdAt: a.createdAt
            }))
    ]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 8);

    return {
        data: {
            stats: {
                totalStudents: studentsRes.count ?? students.length,
                totalFaculty: facultyRes.count ?? faculty.length,
                totalCourses: coursesRes.count ?? courses.length,
                activeCourses: courses.filter((c) => (c.status || "Active") === "Active").length,
                totalEnrollments: courses.reduce((sum, c) => sum + (c.enrollmentCount || 0), 0),
                totalAssignments: assignmentsRes.count ?? assignments.length
            },
            studentStatusBreakdown: Object.entries(statusCounts).map(([status, count]) => ({ status, count })),
            departmentDistribution: Array.from(deptMap.values()).sort(
                (a, b) => (b.students + b.courses) - (a.students + a.courses)
            ),
            enrollmentTrends: [],
            courseEnrollmentStats: courses.slice(0, 8).map((c) => ({
                courseId: c._id,
                courseName: c.courseName,
                courseCode: c.courseCode,
                department: c.department,
                enrollments: c.enrollmentCount || 0
            })),
            recentStudents,
            recentCourses,
            recentEnrollments: [],
            recentActivities
        }
    };
};

const buildFacultyFallback = async () => {
    const [studentsRes, coursesRes] = await Promise.all([getStudents(), getCourses()]);
    const assignedCourses = (coursesRes.data || []).map((course) => ({
        ...course,
        enrolledCount: course.enrollmentCount || 0
    }));
    return {
        data: {
            stats: {
                assignedCoursesCount: assignedCourses.length,
                activeAssignedCourses: assignedCourses.filter((c) => (c.status || "Active") === "Active").length,
                totalEnrolledStudents: assignedCourses.reduce((sum, c) => sum + (c.enrolledCount || 0), 0),
                totalStudents: studentsRes.count ?? (studentsRes.data || []).length
            },
            assignedCourses,
            recentEnrollments: []
        }
    };
};

const buildStudentFallback = async () => {
    const [coursesRes, enrollmentsRes] = await Promise.all([getCourses(), getMyEnrollments()]);
    const enrollments = (enrollmentsRes.data || []).filter((entry) => entry.course);
    const enrolledCourses = enrollments.map((entry) => entry.course);
    const totalCredits = enrolledCourses.reduce((sum, course) => sum + (Number(course.credits) || 0), 0);

    return {
        data: {
            stats: {
                availableCoursesCount: coursesRes.count ?? (coursesRes.data || []).length,
                enrolledCoursesCount: enrolledCourses.length,
                totalCredits
            },
            enrolledCourses,
            recentActivities: enrollments.slice(0, 6).map((entry) => ({
                id: entry._id,
                courseId: entry.course._id,
                courseName: entry.course.courseName,
                courseCode: entry.course.courseCode,
                department: entry.course.department,
                createdAt: entry.createdAt
            }))
        }
    };
};

export const getDashboardSummary = async (role) => {
    try {
        return (await axiosInstance.get("/dashboard/summary")).data;
    } catch (error) {
        if (error.response?.status !== 404) {
            throw error;
        }
        if (role === "admin") return buildAdminFallback();
        if (role === "faculty") return buildFacultyFallback();
        return buildStudentFallback();
    }
};

export const searchCampus = async (q, role) => {
    try {
        return (await axiosInstance.get("/dashboard/search", { params: { q } })).data;
    } catch (error) {
        if (error.response?.status !== 404) {
            throw error;
        }
        const term = q.trim().toLowerCase();
        const [studentsRes, facultyRes, coursesRes] = await Promise.all([
            role === "admin" || role === "faculty" ? getStudents() : Promise.resolve({ data: [] }),
            role === "admin" ? getFaculty() : Promise.resolve({ data: [] }),
            getCourses()
        ]);
        const students = (studentsRes.data || [])
            .filter((s) => (
                s.name?.toLowerCase().includes(term) ||
                s.email?.toLowerCase().includes(term) ||
                s.enrollmentNumber?.toLowerCase().includes(term)
            ))
            .slice(0, 5);
        const faculty = (facultyRes.data || [])
            .filter((f) => (
                f.name?.toLowerCase().includes(term) ||
                f.email?.toLowerCase().includes(term) ||
                f.employeeId?.toLowerCase().includes(term)
            ))
            .slice(0, 5);
        const courses = (coursesRes.data || [])
            .filter((c) => (
                c.courseName?.toLowerCase().includes(term) ||
                c.courseCode?.toLowerCase().includes(term) ||
                c.department?.toLowerCase().includes(term)
            ))
            .slice(0, 5);
        return { data: { students, faculty, courses } };
    }
};
