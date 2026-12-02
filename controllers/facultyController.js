import Faculty from "../models/Faculty.js";
import CourseAssignment from "../models/CourseAssignment.js";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { buildPagination, escapeRegex, parseListQuery } from "../utils/validation.js";

const validateFacultyUpdate = (data) => {
    if (!data || typeof data !== "object" || Array.isArray(data) || Object.keys(data).length === 0) {
        return "Please provide at least one field to update";
    }
    for (const field of ["name", "department", "specialization"]) {
        if (data[field] !== undefined) {
            if (typeof data[field] !== "string" || !data[field].trim()) {
                return `${field} must be a non-empty string`;
            }
            data[field] = data[field].trim();
        }
    }
    if (data.experience !== undefined) {
        const experience = Number(data.experience);
        if (!Number.isFinite(experience) || experience < 0) {
            return "Experience must be a non-negative number";
        }
        data.experience = experience;
    }
    return null;
};

export const createFaculty = async (req, res) => {
    try {
        const data = { ...req.body };
        data.role = "faculty";
        data.email = data.email.trim().toLowerCase();
        data.name = data.name.trim();
        data.employeeId = data.employeeId.trim();
        data.department = data.department.trim();
        data.specialization = data.specialization.trim();
        data.password = await bcrypt.hash(data.password, 10);
        const faculty = await Faculty.create(data);
        const safeFaculty = faculty.toObject();
        delete safeFaculty.password;
        return res.status(201).json({
            message: "Faculty created successfully",
            data: safeFaculty
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email or Employee ID already exists"
            });
        }
        return res.status(400).json({ message: error.message });
    }
};

export const getAllFaculty = async (req, res) => {
    try {
        const { search, hasPagination, page, limit, sortBy, sortOrder } = parseListQuery(
            req.query,
            ["createdAt", "name", "email", "employeeId", "department", "specialization", "experience"],
            "createdAt"
        );

        const filter = { role: "faculty" };
        if (search) {
            const regex = new RegExp(escapeRegex(search), "i");
            filter.$or = [
                { name: regex },
                { email: regex },
                { employeeId: regex },
                { department: regex },
                { specialization: regex }
            ];
        }
        if (typeof req.query.department === "string" && req.query.department.trim()) {
            filter.department = req.query.department.trim();
        }
        if (typeof req.query.specialization === "string" && req.query.specialization.trim()) {
            filter.specialization = req.query.specialization.trim();
        }

        const sort = { [sortBy]: sortOrder };
        const baseQuery = Faculty.find(filter).select("-password").sort(sort);

        const [facultyList, total, departments, specializations] = await Promise.all([
            hasPagination ? baseQuery.skip((page - 1) * limit).limit(limit) : baseQuery,
            Faculty.countDocuments(filter),
            Faculty.distinct("department", { role: "faculty" }),
            Faculty.distinct("specialization", { role: "faculty" })
        ]);

        const facultyIds = facultyList.map((member) => member._id);
        const assignments = facultyIds.length
            ? await CourseAssignment.find({ faculty: { $in: facultyIds } })
                .populate("course", "courseName courseCode department semester credits status")
            : [];

        const coursesByFaculty = new Map();
        for (const assignment of assignments) {
            if (!assignment.course) continue;
            const key = assignment.faculty.toString();
            if (!coursesByFaculty.has(key)) coursesByFaculty.set(key, []);
            coursesByFaculty.get(key).push(assignment.course);
        }

        const data = facultyList.map((member) => {
            const obj = member.toObject();
            obj.assignedCourses = coursesByFaculty.get(member._id.toString()) || [];
            return obj;
        });

        return res.status(200).json({
            count: total,
            data,
            pagination: buildPagination(total, page, limit),
            filters: {
                departments: departments.filter(Boolean).sort(),
                specializations: specializations.filter(Boolean).sort()
            }
        });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

export const getFacultyById = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid faculty ID" });
        }
        const [faculty, assignments] = await Promise.all([
            Faculty.findById(req.params.id).select("-password"),
            CourseAssignment.find({ faculty: req.params.id })
                .populate("course", "courseName courseCode department semester credits status")
        ]);

        if (!faculty) {
            return res.status(404).json({ message: "Faculty not found" });
        }

        const facultyData = faculty.toObject();
        facultyData.assignedCourses = assignments
            .map((assignment) => assignment.course)
            .filter(Boolean);

        return res.status(200).json({ data: facultyData });
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
};

export const updateMyProfile = async (req, res) => {
    try {
        const data = { ...req.body };
        const allowedFields = ["name", "department", "specialization", "experience"];
        const invalidFields = Object.keys(data).filter((field) => !allowedFields.includes(field));
        if (invalidFields.length > 0) {
            return res.status(400).json({
                message: "These fields cannot be updated",
                fields: invalidFields
            });
        }
        const validationError = validateFacultyUpdate(data);
        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        const faculty = await Faculty.findByIdAndUpdate(
            req.userId,
            { $set: data },
            { returnDocument: "after", runValidators: true }
        ).select("-password");

        if (!faculty) {
            return res.status(404).json({ message: "Faculty not found" });
        }

        return res.status(200).json({
            message: "Your profile updated successfully",
            data: faculty
        });
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
};

export const updateFaculty = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid faculty ID" });
        }
        const data = { ...req.body };
        const allowedFields = ["name", "department", "specialization", "experience"];
        const invalidFields = Object.keys(data).filter((field) => !allowedFields.includes(field));
        if (invalidFields.length > 0) {
            return res.status(400).json({
                message: "These fields cannot be updated",
                fields: invalidFields
            });
        }
        const validationError = validateFacultyUpdate(data);
        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        const faculty = await Faculty.findByIdAndUpdate(
            req.params.id,
            { $set: data },
            { returnDocument: "after", runValidators: true }
        ).select("-password");

        if (!faculty) {
            return res.status(404).json({ message: "Faculty not found" });
        }

        return res.status(200).json({
            message: "Faculty updated successfully",
            data: faculty
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email or Employee ID already exists"
            });
        }
        return res.status(400).json({ message: error.message });
    }
};

export const deleteFaculty = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid faculty ID" });
        }
        if (await CourseAssignment.exists({ faculty: req.params.id })) {
            return res.status(409).json({
                message: "Remove this faculty member's course assignments before deleting the faculty member"
            });
        }
        const faculty = await Faculty.findByIdAndDelete(req.params.id);
        if (!faculty) {
            return res.status(404).json({ message: "Faculty not found" });
        }
        return res.status(200).json({ message: "Faculty deleted successfully" });
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
};
