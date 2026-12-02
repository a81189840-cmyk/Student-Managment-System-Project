import mongoose from "mongoose";

export const isValidEmail = (email) =>
    typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

export const isValidName = (name) =>
    typeof name === "string" && name.trim().length >= 2;

export const isValidPhone = (phone) =>
    typeof phone === "string" && /^\+?[0-9]{10,15}$/.test(phone.trim());

export const isValidDOB = (DOB) => {
    const date = new Date(DOB);
    return !Number.isNaN(date.getTime()) && date < new Date();
};

export const isValidSemester = (semester) => {
    const num = Number(semester);
    return Number.isInteger(num) && num >= 1 && num <= 8;
};

export const isValidObjectId = (id) => mongoose.isValidObjectId(id);

export const escapeRegex = (value = "") =>
    String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const parseListQuery = (query = {}, allowedSortFields = ["createdAt"], defaultSortField = "createdAt") => {
    const search = typeof query.search === "string" ? query.search.trim() : "";
    const hasPagination = query.page !== undefined || query.limit !== undefined;
    const page = hasPagination ? Math.max(1, Number.parseInt(query.page, 10) || 1) : 1;
    const limit = hasPagination ? Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 10)) : 0;

    const requestedSort = typeof query.sortBy === "string" ? query.sortBy.trim() : defaultSortField;
    const sortBy = allowedSortFields.includes(requestedSort) ? requestedSort : defaultSortField;
    const sortOrder = query.sortOrder === "asc" ? 1 : -1;

    return { search, hasPagination, page, limit, sortBy, sortOrder };
};

export const buildPagination = (total, page, limit) => {
    if (!limit) {
        return { page: 1, limit: total, total, totalPages: 1 };
    }
    return {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit))
    };
};
