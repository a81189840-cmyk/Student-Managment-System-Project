import mongoose from 'mongoose';

const courseFields = ['courseName', 'courseCode', 'description', 'department', 'semester', 'credits', 'status'];
const assignmentFields = ['facultyId', 'courseId'];

const validateFields = (body, allowedFields, requiredFields, res) => {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        res.status(400).json({ message: 'A JSON object is required' });
        return false;
    }

    const invalidFields = Object.keys(body).filter((field) => !allowedFields.includes(field));
    if (invalidFields.length) {
        res.status(400).json({ message: 'Unsupported fields provided', fields: invalidFields });
        return false;
    }

    const missingFields = requiredFields.filter((field) => body[field] === undefined || body[field] === null || body[field] === '');
    if (missingFields.length) {
        res.status(400).json({ message: 'Required fields are missing', fields: missingFields });
        return false;
    }
    return true;
};

const validateCourseValues = (body, res) => {
    const stringFields = ['courseName', 'courseCode', 'description', 'department'];
    for (const field of stringFields) {
        if (body[field] !== undefined && (typeof body[field] !== 'string' || !body[field].trim())) {
            res.status(400).json({ message: `${field} must be a non-empty string` });
            return false;
        }
    }
    if (body.semester !== undefined && (!Number.isInteger(Number(body.semester)) || Number(body.semester) < 1 || Number(body.semester) > 8)) {
        res.status(400).json({ message: 'Semester must be an integer between 1 and 8' });
        return false;
    }
    if (body.credits !== undefined && (!Number.isInteger(Number(body.credits)) || Number(body.credits) < 1)) {
        res.status(400).json({ message: 'Credits must be a positive integer' });
        return false;
    }
    if (body.status !== undefined && !['Active', 'Inactive'].includes(body.status)) {
        res.status(400).json({ message: 'Status must be Active or Inactive' });
        return false;
    }
    return true;
};

export const validateCourse = (req, res, next) => {
    const requiredFields = req.method === 'POST' ? courseFields.filter((field) => field !== 'status') : [];
    if (!validateFields(req.body, courseFields, requiredFields, res) || !validateCourseValues(req.body, res)) {
        return;
    }
    if (req.method !== 'POST' && Object.keys(req.body).length === 0) {
        return res.status(400).json({ message: 'Provide at least one course field to update' });
    }
    for (const field of ['courseName', 'courseCode', 'description', 'department']) {
        if (req.body[field] !== undefined) req.body[field] = req.body[field].trim();
    }
    if (req.body.semester !== undefined) req.body.semester = Number(req.body.semester);
    if (req.body.credits !== undefined) req.body.credits = Number(req.body.credits);
    next();
};

export const validateAssignment = (req, res, next) => {
    const requiredFields = req.method === 'POST' ? assignmentFields : [];
    if (!validateFields(req.body, assignmentFields, requiredFields, res)) return;
    if (req.method !== 'POST' && Object.keys(req.body).length === 0) {
        return res.status(400).json({ message: 'Provide facultyId or courseId to update' });
    }
    for (const field of assignmentFields) {
        if (req.body[field] !== undefined && !mongoose.isValidObjectId(req.body[field])) {
            return res.status(400).json({ message: `${field} must be a valid ID` });
        }
    }
    next();
};

export const validateEnrollment = (req, res, next) => {
    if (!validateFields(req.body, ['courseId'], ['courseId'], res)) return;
    if (!mongoose.isValidObjectId(req.body.courseId)) {
        return res.status(400).json({ message: 'courseId must be a valid ID' });
    }
    next();
};
