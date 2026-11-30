import Course from "../models/Courses.js";
import Enrollment from "../models/Enrollment.js";

const activeCourseFilter = { $or: [{ status: "Active" }, { status: { $exists: false } }] };

export const getMyEnrollments = async (req, res) => {
    try {
        const enrollments = await Enrollment.find({ student: req.userId })
            .populate("course", "courseName courseCode description department semester credits status")
            .sort({ createdAt: -1 });
        return res.status(200).json({ count: enrollments.length, data: enrollments });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

export const enrollInCourse = async (req, res) => {
    try {
        const { courseId } = req.body;
        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }
        if (course.status && course.status !== "Active") {
            return res.status(409).json({ message: "You cannot enroll in an inactive course" });
        }

        const enrollment = await Enrollment.create({ student: req.userId, course: course._id });
        await enrollment.populate("course", "courseName courseCode description department semester credits status");
        return res.status(201).json({ message: "Enrolled in course successfully", data: enrollment });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "You are already enrolled in this course" });
        }
        if (error.name === "CastError" || error.name === "ValidationError") {
            return res.status(400).json({ message: error.message });
        }
        return res.status(500).json({ message: error.message });
    }
};
