import Student from "../models/Student.js";
import Enrollment from "../models/Enrollment.js";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import {
    buildPagination,
    escapeRegex,
    isValidDOB,
    isValidEmail,
    isValidName,
    isValidPhone,
    isValidSemester,
    parseListQuery
} from "../utils/validation.js";

const handleDuplicateError = (error, res) => {
    if (error.code === 11000) {
        return res.status(409).json({
            message: "Email, phone, or enrollment number already exists"
        });
    }
    return null;
};

export const createStudent = async (req, res) => {
    try {
        const { name, email, phone, DOB, address, enrollmentNumber, department, semester, password, status } = req.body;
        if (
            !name || !email || !phone || !DOB || !address || !enrollmentNumber || !department || semester === undefined || !password
        ) {
            return res.status(400).json({ message: "All fields are required" });
        }
        if (
            typeof name !== "string" || typeof email !== "string" || typeof phone !== "string" || typeof address !== "string" || typeof enrollmentNumber !== "string" || typeof department !== "string" || typeof password !== "string"
        ) {
            return res.status(400).json({ message: "Invalid input data types" });
        }
        if (!isValidName(name)) {
            return res.status(400).json({ message: "Name must contain at least 2 characters" });
        }
        if (!isValidEmail(email)) {
            return res.status(400).json({ message: "Please enter a valid email" });
        }
        if (!isValidPhone(phone)) {
            return res.status(400).json({ message: "Please enter a valid phone number" });
        }
        if (password.length < 8) {
            return res.status(400).json({ message: "Password must contain at least 8 characters" });
        }
        if (!address.trim() || !enrollmentNumber.trim() || !department.trim()) {
            return res.status(400).json({ message: "Address, enrollment number and department cannot be empty" });
        }
        if (!isValidSemester(semester)) {
            return res.status(400).json({ message: "Semester must be between 1 and 8" });
        }
        if (!isValidDOB(DOB)) {
            return res.status(400).json({ message: "Please enter a valid past date of birth" });
        }
        if (status !== undefined && !["Active", "Inactive", "Graduated"].includes(status)) {
            return res.status(400).json({ message: "Invalid student status" });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const student = await Student.create({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            phone: phone.trim(),
            DOB: new Date(DOB),
            address: address.trim(),
            enrollmentNumber: enrollmentNumber.trim(),
            department: department.trim(),
            semester: Number(semester),
            status: status || "Active",
            password: hashedPassword,
            role: "student"
        });
        const safeStudent = student.toObject();
        delete safeStudent.password;
        return res.status(201).json({ message: "Student created successfully", data: safeStudent });
    } catch (error) {
        const duplicateResponse = handleDuplicateError(error, res);
        if (duplicateResponse) return duplicateResponse;
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({ message: error.message });
        }
        console.error("Create student error:", error.message);
        return res.status(500).json({ message: "Internal server error" });
    }
};

export const getAllStudents = async (req, res) => {
    try {
        const { search, hasPagination, page, limit, sortBy, sortOrder } = parseListQuery(
            req.query,
            ["createdAt", "name", "email", "department", "semester", "status", "enrollmentNumber"],
            "createdAt"
        );

        const filter = {};
        if (search) {
            const regex = new RegExp(escapeRegex(search), "i");
            filter.$or = [
                { name: regex },
                { email: regex },
                { enrollmentNumber: regex },
                { department: regex }
            ];
        }
        if (typeof req.query.department === "string" && req.query.department.trim()) {
            filter.department = req.query.department.trim();
        }
        if (req.query.semester !== undefined && req.query.semester !== "") {
            if (!isValidSemester(req.query.semester)) {
                return res.status(400).json({ message: "Semester filter must be between 1 and 8" });
            }
            filter.semester = Number(req.query.semester);
        }
        if (typeof req.query.status === "string" && req.query.status.trim()) {
            if (!["Active", "Inactive", "Graduated"].includes(req.query.status.trim())) {
                return res.status(400).json({ message: "Invalid status filter" });
            }
            filter.status = req.query.status.trim();
        }

        const sort = { [sortBy]: sortOrder };
        const baseQuery = Student.find(filter).select("-password").sort(sort);

        const [students, total, departments] = await Promise.all([
            hasPagination ? baseQuery.skip((page - 1) * limit).limit(limit) : baseQuery,
            Student.countDocuments(filter),
            Student.distinct("department")
        ]);

        return res.status(200).json({
            count: total,
            data: students,
            pagination: buildPagination(total, page, limit),
            filters: { departments: departments.filter(Boolean).sort() }
        });
    } catch (error) {
        console.error("Get students error:", error.message);
        return res.status(500).json({ message: "Internal server error" });
    }
};

export const getStudentById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ message: "Invalid student ID" });
        }
        if (req.role === "student" && id !== req.userId) {
            return res.status(403).json({ message: "You can only view your own student record" });
        }
        const [student, enrollments] = await Promise.all([
            Student.findById(id).select("-password"),
            Enrollment.find({ student: id })
                .populate("course", "courseName courseCode department semester credits status")
                .sort({ createdAt: -1 })
        ]);
        if (!student) {
            return res.status(404).json({ message: "Student not found" });
        }
        const studentData = student.toObject();
        studentData.enrollments = enrollments
            .filter((entry) => entry.course)
            .map((entry) => ({
                _id: entry._id,
                enrolledAt: entry.createdAt,
                course: entry.course
            }));
        return res.status(200).json({ data: studentData });
    } catch (error) {
        console.error("Get student error:", error.message);
        return res.status(500).json({ message: "Internal server error" });
    }
};

export const updateMyProfile = async (req, res) => {
    try {
        const data = req.body;
        const allowedFields = ["phone", "address"];
        const invalidFields = Object.keys(data).filter((field) => !allowedFields.includes(field));
        if (invalidFields.length > 0) {
            return res.status(400).json({ message: "These fields cannot be updated", fields: invalidFields });
        }
        if (Object.keys(data).length === 0) {
            return res.status(400).json({ message: "Please provide at least one field to update" });
        }
        if (data.phone !== undefined && !isValidPhone(data.phone)) {
            return res.status(400).json({ message: "Invalid phone number" });
        }
        if (data.address !== undefined && (typeof data.address !== "string" || !data.address.trim())) {
            return res.status(400).json({ message: "Invalid address" });
        }
        const updateData = { ...data };
        if (updateData.phone !== undefined) updateData.phone = updateData.phone.trim();
        if (updateData.address !== undefined) updateData.address = updateData.address.trim();

        const student = await Student.findByIdAndUpdate(
            req.userId,
            { $set: updateData },
            { returnDocument: "after", runValidators: true }
        ).select("-password");

        if (!student) {
            return res.status(404).json({ message: "Student not found" });
        }

        return res.status(200).json({
            message: "Your profile updated successfully",
            data: student
        });
    } catch (error) {
        const duplicateResponse = handleDuplicateError(error, res);
        if (duplicateResponse) return duplicateResponse;
        return res.status(400).json({ message: error.message });
    }
};

export const updateStudent = async (req, res) => {
    try {
        const { id } = req.params;
        const data = req.body;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ message: "Invalid student ID" });
        }

        const allowedFields = ["name", "phone", "DOB", "address", "department", "semester", "status"];
        const invalidFields = Object.keys(data).filter((field) => !allowedFields.includes(field));
        if (invalidFields.length > 0) {
            return res.status(400).json({ message: "These fields cannot be updated", fields: invalidFields });
        }
        if (Object.keys(data).length === 0) {
            return res.status(400).json({ message: "Please provide at least one field to update" });
        }
        if (data.name !== undefined && !isValidName(data.name)) {
            return res.status(400).json({ message: "Invalid name" });
        }
        if (data.phone !== undefined && !isValidPhone(data.phone)) {
            return res.status(400).json({ message: "Invalid phone number" });
        }
        if (data.DOB !== undefined && !isValidDOB(data.DOB)) {
            return res.status(400).json({ message: "Invalid date of birth" });
        }
        if (data.address !== undefined && (typeof data.address !== "string" || !data.address.trim())) {
            return res.status(400).json({ message: "Invalid address" });
        }
        if (data.department !== undefined && (typeof data.department !== "string" || !data.department.trim())) {
            return res.status(400).json({ message: "Invalid department" });
        }
        if (data.semester !== undefined && !isValidSemester(data.semester)) {
            return res.status(400).json({ message: "Semester must be between 1 and 8" });
        }
        if (data.status !== undefined && !["Active", "Inactive", "Graduated"].includes(data.status)) {
            return res.status(400).json({ message: "Invalid student status" });
        }

        const updateData = { ...data };
        if (updateData.name !== undefined) updateData.name = updateData.name.trim();
        if (updateData.phone !== undefined) updateData.phone = updateData.phone.trim();
        if (updateData.address !== undefined) updateData.address = updateData.address.trim();
        if (updateData.department !== undefined) updateData.department = updateData.department.trim();
        if (updateData.semester !== undefined) updateData.semester = Number(updateData.semester);

        const student = await Student.findByIdAndUpdate(
            id,
            { $set: updateData },
            { returnDocument: "after", runValidators: true }
        ).select("-password");

        if (!student) {
            return res.status(404).json({ message: "Student not found" });
        }

        return res.status(200).json({
            message: "Student updated successfully",
            data: student
        });
    } catch (error) {
        const duplicateResponse = handleDuplicateError(error, res);
        if (duplicateResponse) return duplicateResponse;
        return res.status(400).json({ message: error.message });
    }
};

export const deleteStudent = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ message: "Invalid student ID" });
        }
        if (await Enrollment.exists({ student: id })) {
            return res.status(409).json({
                message: "Remove this student's enrollments before deleting the student"
            });
        }
        const student = await Student.findByIdAndDelete(id);
        if (!student) {
            return res.status(404).json({ message: "Student not found" });
        }
        return res.status(200).json({ message: "Student deleted successfully" });
    } catch (error) {
        console.error("Delete student error:", error.message);
        return res.status(500).json({ message: "Internal server error" });
    }
};
