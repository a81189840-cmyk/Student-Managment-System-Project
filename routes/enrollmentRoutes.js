import express from "express";
import { enrollInCourse, getMyEnrollments } from "../controllers/enrollmentController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import { validateEnrollment } from "../middleware/courseValidation.js";

const router = express.Router();
router.get("/me", protect, authorizeRoles("student"), getMyEnrollments);
router.post("/", protect, authorizeRoles("student"), validateEnrollment, enrollInCourse);

export default router;
