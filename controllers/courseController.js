import Course from "../models/Courses.js";
import CourseAssignment from "../models/CourseAssignment.js";
import Enrollment from "../models/Enrollment.js";
import mongoose from "mongoose";

const activeCourseFilter = { $or: [{ status: "Active" }, { status: { $exists: false } }] };

const canViewCourse = async (courseId, req) => {
    if (req.role === "admin") return true;
    if (req.role === "student") {
        const [isActive, isEnrolled] = await Promise.all([
            Course.exists({ _id: courseId, ...activeCourseFilter }),
            Enrollment.exists({ course: courseId, student: req.userId })
        ]);
        return Boolean(isActive || isEnrolled);
    }
    return CourseAssignment.exists({ course: courseId, faculty: req.userId });
};

export const createCourse = async (req, res) => {
    try {
        const course = await Course.create(req.body);
        res.status(201).json({ message: "Course created successfully", data: course });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "A course with this name already exists" });
        }
        res.status(400).json({ message: error.message });
    }
};

export const getAllCourses = async (req, res) => {
    try {
        let courses;
        if (req.role === "student") {
            courses = await Course.find(activeCourseFilter).sort({ courseName: 1 });
        } else if (req.role === "faculty") {
            const courseIds = await CourseAssignment.distinct("course", { faculty: req.userId });
            courses = await Course.find({ _id: { $in: courseIds } }).sort({ courseName: 1 });
        } else {
            courses = await Course.find().sort({ courseName: 1 });
        }
        res.status(200).json({ count: courses.length, data: courses });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getCourseById = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid course ID" });
        }
        const course = await Course.findById(req.params.id);
        if (!course || !(await canViewCourse(course._id, req))) {
            return res.status(404).json({ message: "Course not found" });
        }
        const courseData = course.toObject();
        if (req.role === "admin" || req.role === "faculty") {
            const enrollments = await Enrollment.find({ course: course._id })
                .populate("student", "name email enrollmentNumber department semester status")
                .sort({ createdAt: -1 });
            courseData.enrolledStudents = enrollments
                .map((enrollment) => enrollment.student)
                .filter(Boolean);
        }
        const assignments = await CourseAssignment.find({ course: course._id })
            .populate("faculty", "name email employeeId department");
        courseData.instructors = assignments
            .map((assignment) => assignment.faculty)
            .filter(Boolean);
        res.status(200).json({ data: courseData });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

export const updateCourse = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid course ID" });
        }
        const course = await Course.findByIdAndUpdate(req.params.id, { $set: req.body }, { returnDocument: "after", runValidators: true });
        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }
        res.status(200).json({ message: "Course updated successfully", data: course });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "A course with this name already exists" });
        }
        res.status(400).json({ message: error.message });
    }
};

export const deleteCourse = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid course ID" });
        }
        const [assignment, enrollment] = await Promise.all([
            CourseAssignment.exists({ course: req.params.id }),
            Enrollment.exists({ course: req.params.id })
        ]);
        if (assignment || enrollment) {
            return res.status(409).json({ message: "Remove faculty assignments and student enrollments before deleting this course" });
        }
        const course = await Course.findByIdAndDelete(req.params.id);
        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }
        res.status(200).json({ message: "Course deleted successfully" });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};
