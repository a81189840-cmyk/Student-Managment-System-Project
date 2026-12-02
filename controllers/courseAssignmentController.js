import mongoose from "mongoose";
import Course from "../models/Courses.js";
import CourseAssignment from "../models/CourseAssignment.js";
import Faculty from "../models/Faculty.js";
import { buildPagination, parseListQuery } from "../utils/validation.js";

const populateAssignment = (query) => query
    .populate("faculty", "name email employeeId department")
    .populate("course", "courseName courseCode department semester credits status");

const resolveReferences = async (facultyId, courseId) => {
    const [faculty, course] = await Promise.all([
        Faculty.findOne({ _id: facultyId, role: "faculty" }).select("_id"),
        Course.findById(courseId).select("_id")
    ]);
    return { faculty, course };
};

const validateReferences = async (facultyId, courseId, res) => {
    const { faculty, course } = await resolveReferences(facultyId, courseId);
    if (!faculty) {
        res.status(404).json({ message: "Faculty member not found" });
        return false;
    }
    if (!course) {
        res.status(404).json({ message: "Course not found" });
        return false;
    }
    return true;
};

export const getAssignments = async (req, res) => {
    try {
        const { search, hasPagination, page, limit } = parseListQuery(req.query);
        const filter = req.role === "admin" ? {} : { faculty: req.userId };
        if (req.role === "admin" && req.query.facultyId && mongoose.isValidObjectId(req.query.facultyId)) {
            filter.faculty = req.query.facultyId;
        }
        if (req.query.courseId && mongoose.isValidObjectId(req.query.courseId)) {
            filter.course = req.query.courseId;
        }

        const allMatching = await populateAssignment(CourseAssignment.find(filter).sort({ createdAt: -1 }));
        const queryLower = search.toLowerCase();
        const filtered = queryLower
            ? allMatching.filter((item) => (
                item.faculty?.name?.toLowerCase().includes(queryLower) ||
                item.faculty?.employeeId?.toLowerCase().includes(queryLower) ||
                item.course?.courseName?.toLowerCase().includes(queryLower) ||
                item.course?.courseCode?.toLowerCase().includes(queryLower) ||
                item.course?.department?.toLowerCase().includes(queryLower)
            ))
            : allMatching;

        const total = filtered.length;
        const data = hasPagination
            ? filtered.slice((page - 1) * limit, page * limit)
            : filtered;

        return res.status(200).json({
            count: total,
            data,
            pagination: buildPagination(total, page, limit)
        });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

export const createAssignment = async (req, res) => {
    try {
        const { facultyId, courseId } = req.body;
        if (!(await validateReferences(facultyId, courseId, res))) return;
        const assignment = await CourseAssignment.create({ faculty: facultyId, course: courseId });
        await assignment.populate([
            { path: "faculty", select: "name email employeeId department" },
            { path: "course", select: "courseName courseCode department semester credits status" }
        ]);
        return res.status(201).json({ message: "Course assigned to faculty successfully", data: assignment });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "This course is already assigned to that faculty member" });
        }
        return res.status(400).json({ message: error.message });
    }
};

export const updateAssignment = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid assignment ID" });
        }
        const assignment = await CourseAssignment.findById(req.params.id);
        if (!assignment) {
            return res.status(404).json({ message: "Assignment not found" });
        }

        const facultyId = req.body.facultyId || assignment.faculty.toString();
        const courseId = req.body.courseId || assignment.course.toString();
        if (!(await validateReferences(facultyId, courseId, res))) return;

        assignment.faculty = facultyId;
        assignment.course = courseId;
        await assignment.save();
        await assignment.populate([
            { path: "faculty", select: "name email employeeId department" },
            { path: "course", select: "courseName courseCode department semester credits status" }
        ]);
        return res.status(200).json({ message: "Assignment updated successfully", data: assignment });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "This course is already assigned to that faculty member" });
        }
        return res.status(400).json({ message: error.message });
    }
};

export const deleteAssignment = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid assignment ID" });
        }
        const assignment = await CourseAssignment.findByIdAndDelete(req.params.id);
        if (!assignment) {
            return res.status(404).json({ message: "Assignment not found" });
        }
        return res.status(200).json({ message: "Assignment removed successfully" });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};
