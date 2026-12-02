import Student from "../models/Student.js";
import Faculty from "../models/Faculty.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
export const registerUser = async (req, res) => {
    try {
        const { name, email, password, role, profile } = req.body || {};
        if (!name || !email || !password || !role || !profile) {
            return res.status(400).json({ message: "All fields are required" });
        }
        if (role !== "student") {
            return res.status(403).json({ message: "Only students can register publicly" });
        }
        if (
            typeof name !== "string" || !name.trim()) {
            return res.status(400).json({ message: "Valid name is required" });
        }
        if (
            typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ) {
            return res.status(400).json({ message: "Valid email is required" });
        }
        if (
            typeof password !== "string" || password.length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters" });
        }
        if (
            typeof profile !== "object" || profile === null || Array.isArray(profile)) {
            return res.status(400).json({ message: "Valid profile is required" });
        }
        const normalizedEmail = email.trim().toLowerCase();
        const existingStudent = await Student.findOne({ email: normalizedEmail });
        const existingFaculty = await Faculty.findOne({ email: normalizedEmail });
        if (existingStudent || existingFaculty) {
            return res.status(409).json({ message: "Email already registered" });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const studentData = {
            name: name.trim(),
            email: normalizedEmail,
            phone: profile.phone,
            DOB: profile.DOB,
            address: profile.address,
            enrollmentNumber: profile.enrollmentNumber,
            department: profile.department,
            semester: profile.semester,
            password: hashedPassword,
            role: "student",
            status: "Active"
        };
        const student = await Student.create(studentData);

        return res.status(201).json({
            message: "Student registered successfully",
            user: { id: student._id, name: student.name, email: student.email, role: student.role }
        });
    } catch (error) {
        console.error("Registration error:", error.message);
        if (error.code === 11000) {
            return res.status(409).json({ message: "Email, phone, or enrollment number already exists" });
        }
        if (
            error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({ message: error.message });
        }
        return res.status(500).json({ message: "Server error" });
    }
};
export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body || {};
        if (
            typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
            return res.status(400).json({ message: "Valid email and password are required" });
        }
        const normalizedEmail = email.trim().toLowerCase();
        let user;
        let role;
        user = await Student.findOne({ email: normalizedEmail });
        if (user) { role = "student"; }
        if (!user) {
            user = await Faculty.findOne({ email: normalizedEmail });
            if (user) { role = user.role; }
        }
        if (!user) {
            return res.status(401).json({ message: "Invalid email or password" });
        }
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ message: "Invalid email or password" });
        }
        if (!process.env.JWT_SECRET) { throw new Error("JWT_SECRET is missing from .env file"); }
        const token = jwt.sign(
            { userId: user._id.toString(), role: role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
        );
        return res.status(200).json({ message: "Login successful", token, user: { id: user._id, name: user.name, email: user.email, role: role } });
    } catch (error) {
        console.error("Login error:", error.message);
        return res.status(500).json({ message: "Server error" });
    }
};
export const getCurrentUser = async (req, res) => {
    try {
        const { userId, role } = req;
        if (!userId || !role) {
            return res.status(401).json({ message: "User authentication required" });
        }
        let user;
        if (role === "student") { user = await Student.findById(userId).select("-password"); }
        else if (role === "faculty" || role === "admin") {
            user = await Faculty.findById(userId).select("-password");
        }
        else {
            return res.status(400).json({ message: "Invalid user role" });
        }
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        return res.status(200).json({
            message: "User details fetched successfully",
            user
        });

    } catch (error) {

        console.error("Get current user error:", error.message);

        return res.status(500).json({
            message: "Server error"
        });
    }
};
export const updateCurrentUser = async (req, res) => {
    try {
        const { userId, role } = req;
        if (!userId || !role) {
            return res.status(401).json({ message: "User authentication required" });
        }
        // Validate request body
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)
        ) {
            return res.status(400).json({ message: "Valid update data is required" });
        }
        const updates = { ...req.body };
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ message: "Please provide fields to update" });
        }
        const allowedStudentFields = ["phone", "address"];
        const allowedFacultyFields = ["name", "department", "specialization", "experience"];
        let allowedFields;
        let Model;
        if (role === "student") {
            allowedFields = allowedStudentFields;
            Model = Student;
        }
        else if (role === "faculty" || role === "admin") {
            allowedFields = allowedFacultyFields;
            Model = Faculty;
        }
        else {
            return res.status(400).json({ message: "Invalid user role" });
        }
        const invalidFields = Object.keys(updates).filter(
            field => !allowedFields.includes(field)
        );
        if (invalidFields.length > 0) {
            return res.status(400).json({ message: "Some fields cannot be updated", fields: invalidFields });
        }
        if (updates.name !== undefined) {
            if (typeof updates.name !== "string" || !updates.name.trim()
            ) {
                return res.status(400).json({ message: "Name must be a non-empty string" });
            }
            updates.name = updates.name.trim();
        }
        if (updates.department !== undefined) {
            if (
                typeof updates.department !== "string" ||
                !updates.department.trim()
            ) {
                return res.status(400).json({
                    message: "Department must be a non-empty string"
                });
            }
            updates.department = updates.department.trim();
        }
        if (
            role === "student" &&
            updates.semester !== undefined
        ) {
            const semester = Number(updates.semester);
            if (
                !Number.isInteger(semester) ||
                semester < 1 ||
                semester > 8
            ) {
                return res.status(400).json({
                    message: "Semester must be between 1 and 8"
                });
            }
            updates.semester = semester;
        }
        if (
            (role === "faculty" || role === "admin") &&
            updates.experience !== undefined
        ) {
            const experience = Number(updates.experience);

            if (
                !Number.isFinite(experience) ||
                experience < 0
            ) {
                return res.status(400).json({
                    message: "Experience must be a non-negative number"
                });
            }
            updates.experience = experience;
        }
        const user = await Model.findByIdAndUpdate(
            userId,
            {
                $set: updates
            },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            message: "Profile updated successfully",
            user
        });

    } catch (error) {

        console.error("Update profile error:", error.message);

        if (
            error.name === "ValidationError" ||
            error.name === "CastError"
        ) {
            return res.status(400).json({
                message: error.message
            });
        }
        if (error.code === 11000) {
            return res.status(409).json({
                message: "A unique field already exists"
            });
        }

        return res.status(500).json({
            message: "Server error"
        });
    }
};

export const changePassword = async (req, res) => {
    try {
        const { userId, role } = req;
        const { currentPassword, newPassword } = req.body || {};
        if (!userId || !role) {
            return res.status(401).json({ message: "User authentication required" });
        }
        if (typeof currentPassword !== "string" || !currentPassword || typeof newPassword !== "string" || newPassword.length < 8) {
            return res.status(400).json({ message: "Current password and a new password of at least 8 characters are required" });
        }
        if (currentPassword === newPassword) {
            return res.status(400).json({ message: "New password must be different from your current password" });
        }

        const Model = role === "student" ? Student : (role === "faculty" || role === "admin") ? Faculty : null;
        if (!Model) {
            return res.status(400).json({ message: "Invalid user role" });
        }

        const user = await Model.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const isCurrentValid = await bcrypt.compare(currentPassword, user.password);
        if (!isCurrentValid) {
            return res.status(401).json({ message: "Current password is incorrect" });
        }

        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();

        return res.status(200).json({ message: "Password updated successfully" });
    } catch (error) {
        console.error("Change password error:", error.message);
        return res.status(500).json({ message: "Server error" });
    }
};