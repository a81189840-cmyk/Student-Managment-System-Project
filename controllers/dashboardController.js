import Course from "../models/Courses.js";
import CourseAssignment from "../models/CourseAssignment.js";
import Enrollment from "../models/Enrollment.js";
import Faculty from "../models/Faculty.js";
import Student from "../models/Student.js";
import { escapeRegex } from "../utils/validation.js";

const activeCourseFilter = { $or: [{ status: "Active" }, { status: { $exists: false } }] };

const getAdminDashboard = async () => {
    const [
        totalStudents,
        totalFaculty,
        totalCourses,
        activeCourses,
        totalEnrollments,
        totalAssignments,
        studentsByDepartment,
        coursesByDepartment,
        statusAgg,
        enrollmentTrendsAgg,
        courseEnrollmentAgg,
        recentStudents,
        recentCourses,
        recentEnrollments,
        recentAssignments
    ] = await Promise.all([
        Student.countDocuments(),
        Faculty.countDocuments({ role: "faculty" }),
        Course.countDocuments(),
        Course.countDocuments(activeCourseFilter),
        Enrollment.countDocuments(),
        CourseAssignment.countDocuments(),
        Student.aggregate([
            { $group: { _id: "$department", students: { $sum: 1 } } }
        ]),
        Course.aggregate([
            { $group: { _id: "$department", courses: { $sum: 1 } } }
        ]),
        Student.aggregate([
            { $group: { _id: "$status", count: { $sum: 1 } } }
        ]),
        Enrollment.aggregate([
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
                    enrollments: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } },
            { $limit: 12 }
        ]),
        Course.aggregate([
            {
                $lookup: {
                    from: "enrollments",
                    localField: "_id",
                    foreignField: "course",
                    as: "enrollmentDocs"
                }
            },
            {
                $project: {
                    courseName: 1,
                    courseCode: 1,
                    department: 1,
                    enrollments: { $size: "$enrollmentDocs" }
                }
            },
            { $sort: { enrollments: -1, courseName: 1 } },
            { $limit: 8 }
        ]),
        Student.find().select("name email enrollmentNumber department semester status createdAt").sort({ createdAt: -1 }).limit(5),
        Course.find().select("courseName courseCode department semester credits status createdAt").sort({ createdAt: -1 }).limit(5),
        Enrollment.find()
            .populate("student", "name email enrollmentNumber department")
            .populate("course", "courseName courseCode department")
            .sort({ createdAt: -1 })
            .limit(5),
        CourseAssignment.find()
            .populate("faculty", "name employeeId")
            .populate("course", "courseName courseCode")
            .sort({ createdAt: -1 })
            .limit(5)
    ]);

    const deptMap = new Map();
    for (const item of studentsByDepartment) {
        const key = item._id || "Unassigned";
        deptMap.set(key, { department: key, students: item.students, courses: 0 });
    }
    for (const item of coursesByDepartment) {
        const key = item._id || "Unassigned";
        const current = deptMap.get(key) || { department: key, students: 0, courses: 0 };
        current.courses = item.courses;
        deptMap.set(key, current);
    }
    const departmentDistribution = Array.from(deptMap.values()).sort(
        (a, b) => (b.students + b.courses) - (a.students + a.courses)
    );

    const statusCounts = { Active: 0, Inactive: 0, Graduated: 0 };
    for (const item of statusAgg) {
        if (item._id && item._id in statusCounts) {
            statusCounts[item._id] = item.count;
        }
    }

    const enrollmentTrends = enrollmentTrendsAgg.map((item) => ({
        period: item._id,
        enrollments: item.enrollments
    }));

    const courseEnrollmentStats = courseEnrollmentAgg.map((item) => ({
        courseId: item._id,
        courseName: item.courseName,
        courseCode: item.courseCode,
        department: item.department,
        enrollments: item.enrollments
    }));

    const recentActivities = [
        ...recentStudents.map((student) => ({
            id: `student-${student._id}`,
            type: "student",
            title: `${student.name} registered`,
            detail: `${student.department} · Semester ${student.semester}`,
            createdAt: student.createdAt
        })),
        ...recentCourses.map((course) => ({
            id: `course-${course._id}`,
            type: "course",
            title: `${course.courseCode} · ${course.courseName} added`,
            detail: `${course.department} · ${course.credits} credits`,
            createdAt: course.createdAt
        })),
        ...recentEnrollments
            .filter((enrollment) => enrollment.student && enrollment.course)
            .map((enrollment) => ({
                id: `enrollment-${enrollment._id}`,
                type: "enrollment",
                title: `${enrollment.student.name} enrolled in ${enrollment.course.courseCode}`,
                detail: enrollment.course.courseName,
                createdAt: enrollment.createdAt
            })),
        ...recentAssignments
            .filter((assignment) => assignment.faculty && assignment.course)
            .map((assignment) => ({
                id: `assignment-${assignment._id}`,
                type: "assignment",
                title: `${assignment.faculty.name} assigned to ${assignment.course.courseCode}`,
                detail: assignment.course.courseName,
                createdAt: assignment.createdAt
            }))
    ]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 8);

    return {
        stats: {
            totalStudents,
            totalFaculty,
            totalCourses,
            activeCourses,
            totalEnrollments,
            totalAssignments
        },
        studentStatusBreakdown: Object.entries(statusCounts).map(([status, count]) => ({ status, count })),
        departmentDistribution,
        enrollmentTrends,
        courseEnrollmentStats,
        recentStudents,
        recentCourses,
        recentEnrollments: recentEnrollments.filter((entry) => entry.student && entry.course),
        recentActivities
    };
};

const getFacultyDashboard = async (userId) => {
    const [assignments, totalStudents] = await Promise.all([
        CourseAssignment.find({ faculty: userId })
            .populate("course", "courseName courseCode department semester credits status")
            .sort({ createdAt: -1 }),
        Student.countDocuments()
    ]);

    const assignedCoursesRaw = assignments.map((item) => item.course).filter(Boolean);
    const courseIds = assignedCoursesRaw.map((course) => course._id);

    const [enrollmentCounts, uniqueStudentIds, recentEnrollments] = courseIds.length
        ? await Promise.all([
            Enrollment.aggregate([
                { $match: { course: { $in: courseIds } } },
                { $group: { _id: "$course", count: { $sum: 1 } } }
            ]),
            Enrollment.distinct("student", { course: { $in: courseIds } }),
            Enrollment.find({ course: { $in: courseIds } })
                .populate("student", "name email enrollmentNumber department semester")
                .populate("course", "courseName courseCode")
                .sort({ createdAt: -1 })
                .limit(6)
        ])
        : [[], [], []];

    const countMap = new Map(enrollmentCounts.map((entry) => [entry._id.toString(), entry.count]));
    const assignedCourses = assignedCoursesRaw.map((course) => ({
        ...course.toObject(),
        enrolledCount: countMap.get(course._id.toString()) || 0
    }));

    return {
        stats: {
            assignedCoursesCount: assignedCourses.length,
            activeAssignedCourses: assignedCourses.filter((course) => (course.status || "Active") === "Active").length,
            totalEnrolledStudents: uniqueStudentIds.length,
            totalStudents
        },
        assignedCourses,
        recentEnrollments: recentEnrollments.filter((entry) => entry.student && entry.course)
    };
};

const getStudentDashboard = async (userId) => {
    const [availableCoursesCount, enrollments] = await Promise.all([
        Course.countDocuments(activeCourseFilter),
        Enrollment.find({ student: userId })
            .populate("course", "courseName courseCode description department semester credits status")
            .sort({ createdAt: -1 })
    ]);

    const enrolledCoursesRaw = enrollments.map((entry) => entry.course).filter(Boolean);
    const courseIds = enrolledCoursesRaw.map((course) => course._id);

    const assignments = courseIds.length
        ? await CourseAssignment.find({ course: { $in: courseIds } })
            .populate("faculty", "name email department")
        : [];

    const instructorsByCourse = new Map();
    for (const assignment of assignments) {
        if (!assignment.faculty) continue;
        const key = assignment.course.toString();
        if (!instructorsByCourse.has(key)) instructorsByCourse.set(key, []);
        instructorsByCourse.get(key).push(assignment.faculty);
    }

    const enrolledCourses = enrolledCoursesRaw.map((course) => ({
        ...course.toObject(),
        instructors: instructorsByCourse.get(course._id.toString()) || []
    }));

    const totalCredits = enrolledCourses.reduce((sum, course) => sum + (Number(course.credits) || 0), 0);

    const recentActivities = enrollments
        .filter((entry) => entry.course)
        .slice(0, 6)
        .map((entry) => ({
            id: entry._id,
            courseId: entry.course._id,
            courseName: entry.course.courseName,
            courseCode: entry.course.courseCode,
            department: entry.course.department,
            createdAt: entry.createdAt
        }));

    return {
        stats: {
            availableCoursesCount,
            enrolledCoursesCount: enrolledCourses.length,
            totalCredits
        },
        enrolledCourses,
        recentActivities
    };
};

export const getDashboardSummary = async (req, res) => {
    try {
        if (req.role === "admin") {
            const data = await getAdminDashboard();
            return res.status(200).json({ data });
        }
        if (req.role === "faculty") {
            const data = await getFacultyDashboard(req.userId);
            return res.status(200).json({ data });
        }
        if (req.role === "student") {
            const data = await getStudentDashboard(req.userId);
            return res.status(200).json({ data });
        }
        return res.status(403).json({ message: "Unauthorized role" });
    } catch (error) {
        console.error("Dashboard summary error:", error.message);
        return res.status(500).json({ message: "Could not load dashboard summary" });
    }
};

export const globalSearch = async (req, res) => {
    try {
        const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
        if (q.length < 2) {
            return res.status(200).json({ data: { students: [], faculty: [], courses: [] } });
        }

        const regex = new RegExp(escapeRegex(q), "i");

        if (req.role === "admin") {
            const [students, faculty, courses] = await Promise.all([
                Student.find({ $or: [{ name: regex }, { email: regex }, { enrollmentNumber: regex }, { department: regex }] })
                    .select("name email enrollmentNumber department semester status")
                    .limit(5),
                Faculty.find({ role: "faculty", $or: [{ name: regex }, { email: regex }, { employeeId: regex }, { department: regex }] })
                    .select("name email employeeId department specialization")
                    .limit(5),
                Course.find({ $or: [{ courseName: regex }, { courseCode: regex }, { department: regex }] })
                    .select("courseName courseCode department semester status")
                    .limit(5)
            ]);
            return res.status(200).json({ data: { students, faculty, courses } });
        }

        if (req.role === "faculty") {
            const assignedIds = await CourseAssignment.distinct("course", { faculty: req.userId });
            const [students, courses] = await Promise.all([
                Student.find({ $or: [{ name: regex }, { email: regex }, { enrollmentNumber: regex }, { department: regex }] })
                    .select("name email enrollmentNumber department semester status")
                    .limit(5),
                Course.find({ _id: { $in: assignedIds }, $or: [{ courseName: regex }, { courseCode: regex }, { department: regex }] })
                    .select("courseName courseCode department semester status")
                    .limit(5)
            ]);
            return res.status(200).json({ data: { students, faculty: [], courses } });
        }

        const courses = await Course.find({
            $and: [
                activeCourseFilter,
                { $or: [{ courseName: regex }, { courseCode: regex }, { department: regex }] }
            ]
        })
            .select("courseName courseCode department semester credits status")
            .limit(8);

        return res.status(200).json({ data: { students: [], faculty: [], courses } });
    } catch (error) {
        console.error("Global search error:", error.message);
        return res.status(500).json({ message: "Search failed" });
    }
};
