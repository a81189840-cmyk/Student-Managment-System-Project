import Course from "../models/Courses.js";
import CourseAssignment from "../models/CourseAssignment.js";
import Enrollment from "../models/Enrollment.js";
import mongoose from "mongoose";
import { buildPagination, escapeRegex, isValidSemester, parseListQuery } from "../utils/validation.js";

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
        const { search, hasPagination, page, limit, sortBy, sortOrder } = parseListQuery(
            req.query,
            ["courseName", "courseCode", "department", "semester", "credits", "status", "createdAt"],
            "courseName"
        );
        const effectiveSortOrder = req.query.sortOrder ? sortOrder : (sortBy === "courseName" ? 1 : -1);

        const conditions = [];
        if (req.role === "student") {
            conditions.push(activeCourseFilter);
        } else if (req.role === "faculty") {
            const assignedIds = await CourseAssignment.distinct("course", { faculty: req.userId });
            conditions.push({ _id: { $in: assignedIds } });
        }

        if (search) {
            const regex = new RegExp(escapeRegex(search), "i");
            conditions.push({
                $or: [
                    { courseName: regex },
                    { courseCode: regex },
                    { department: regex },
                    { description: regex }
                ]
            });
        }
        if (typeof req.query.department === "string" && req.query.department.trim()) {
            conditions.push({ department: req.query.department.trim() });
        }
        if (req.query.semester !== undefined && req.query.semester !== "") {
            if (!isValidSemester(req.query.semester)) {
                return res.status(400).json({ message: "Semester filter must be between 1 and 8" });
            }
            conditions.push({ semester: Number(req.query.semester) });
        }
        if (req.role !== "student" && typeof req.query.status === "string" && req.query.status.trim()) {
            if (!["Active", "Inactive"].includes(req.query.status.trim())) {
                return res.status(400).json({ message: "Invalid status filter" });
            }
            conditions.push({ status: req.query.status.trim() });
        }

        const filter = conditions.length > 1 ? { $and: conditions } : (conditions[0] || {});
        const baseQuery = Course.find(filter).sort({ [sortBy]: effectiveSortOrder });

        const [courses, total, departments] = await Promise.all([
            hasPagination ? baseQuery.skip((page - 1) * limit).limit(limit) : baseQuery,
            Course.countDocuments(filter),
            Course.distinct("department", req.role === "student" ? activeCourseFilter : {})
        ]);

        const courseIds = courses.map((course) => course._id);
        const [assignments, enrollmentCounts] = courseIds.length
            ? await Promise.all([
                CourseAssignment.find({ course: { $in: courseIds } })
                    .populate("faculty", "name email employeeId department"),
                Enrollment.aggregate([
                    { $match: { course: { $in: courseIds } } },
                    { $group: { _id: "$course", count: { $sum: 1 } } }
                ])
            ])
            : [[], []];

        const instructorsByCourse = new Map();
        for (const assignment of assignments) {
            if (!assignment.faculty) continue;
            const key = assignment.course.toString();
            if (!instructorsByCourse.has(key)) instructorsByCourse.set(key, []);
            instructorsByCourse.get(key).push(assignment.faculty);
        }

        const countByCourse = new Map(
            enrollmentCounts.map((entry) => [entry._id.toString(), entry.count])
        );

        const data = courses.map((course) => {
            const obj = course.toObject();
            const idStr = course._id.toString();
            obj.instructors = instructorsByCourse.get(idStr) || [];
            obj.enrollmentCount = countByCourse.get(idStr) || 0;
            return obj;
        });

        res.status(200).json({
            count: total,
            data,
            pagination: buildPagination(total, page, limit),
            filters: { departments: departments.filter(Boolean).sort() }
        });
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
        const [assignments, enrollmentCount] = await Promise.all([
            CourseAssignment.find({ course: course._id }).populate("faculty", "name email employeeId department"),
            Enrollment.countDocuments({ course: course._id })
        ]);
        courseData.instructors = assignments
            .map((assignment) => assignment.faculty)
            .filter(Boolean);
        courseData.enrollmentCount = enrollmentCount;

        if (req.role === "admin" || req.role === "faculty") {
            const enrollments = await Enrollment.find({ course: course._id })
                .populate("student", "name email enrollmentNumber department semester status")
                .sort({ createdAt: -1 });
            courseData.enrolledStudents = enrollments
                .map((enrollment) => enrollment.student)
                .filter(Boolean);
        }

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
        const course = await Course.findByIdAndUpdate(
            req.params.id,
            { $set: req.body },
            { returnDocument: "after", runValidators: true }
        );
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
