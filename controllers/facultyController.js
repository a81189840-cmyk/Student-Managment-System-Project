import Faculty from "../models/Faculty.js";
import CourseAssignment from "../models/CourseAssignment.js";
import bcrypt from "bcryptjs";
export const createFaculty = async (req, res) => {
    try {
        const data = { ...req.body };
        data.role = "faculty";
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


// GET ALL FACULTY
export const getAllFaculty = async (req, res) => {
    try {
        const faculty = await Faculty.find({ role: "faculty" }).select("-password");

        return res.status(200).json({
            count: faculty.length,
            data: faculty
        });

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};


// GET FACULTY BY ID
export const getFacultyById = async (req, res) => {
    try {
        const faculty = await Faculty.findById(req.params.id).select("-password");

        if (!faculty) {
            return res.status(404).json({
                message: "Faculty not found"
            });
        }

        return res.status(200).json({ data: faculty });

    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
};


// FACULTY UPDATE OWN PROFILE
export const updateMyProfile = async (req, res) => {
    try {
        const data = { ...req.body };

        const allowedFields = [
            "name",
            "department",
            "specialization",
            "experience"
        ];

        const invalidFields = Object.keys(data).filter(
            field => !allowedFields.includes(field)
        );

        if (invalidFields.length > 0) {
            return res.status(400).json({
                message: "These fields cannot be updated",
                fields: invalidFields
            });
        }

        const faculty = await Faculty.findByIdAndUpdate(
            req.userId,
            { $set: data },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!faculty) {
            return res.status(404).json({
                message: "Faculty not found"
            });
        }

        return res.status(200).json({
            message: "Your profile updated successfully",
            data: faculty
        });

    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
};


// ADMIN UPDATE FACULTY
export const updateFaculty = async (req, res) => {
    try {
        const data = { ...req.body };

        const allowedFields = [
            "name",
            "department",
            "specialization",
            "experience"
        ];

        const invalidFields = Object.keys(data).filter(
            field => !allowedFields.includes(field)
        );

        if (invalidFields.length > 0) {
            return res.status(400).json({
                message: "These fields cannot be updated",
                fields: invalidFields
            });
        }

        const faculty = await Faculty.findByIdAndUpdate(
            req.params.id,
            { $set: data },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!faculty) {
            return res.status(404).json({
                message: "Faculty not found"
            });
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


// DELETE FACULTY
export const deleteFaculty = async (req, res) => {
    try {
        if (await CourseAssignment.exists({ faculty: req.params.id })) {
            return res.status(409).json({
                message: "Remove this faculty member's course assignments before deleting the faculty member"
            });
        }
        const faculty = await Faculty.findByIdAndDelete(req.params.id);

        if (!faculty) {
            return res.status(404).json({
                message: "Faculty not found"
            });
        }

        return res.status(200).json({
            message: "Faculty deleted successfully"
        });

    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
};