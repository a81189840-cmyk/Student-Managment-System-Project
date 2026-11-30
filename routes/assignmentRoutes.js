import express from "express";
import { createAssignment, deleteAssignment, getAssignments, updateAssignment } from "../controllers/courseAssignmentController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import { validateAssignment } from "../middleware/courseValidation.js";

const router = express.Router();
router.get("/", protect, authorizeRoles("admin", "faculty"), getAssignments);
router.post("/", protect, authorizeRoles("admin"), validateAssignment, createAssignment);
router.put("/:id", protect, authorizeRoles("admin"), validateAssignment, updateAssignment);
router.delete("/:id", protect, authorizeRoles("admin"), deleteAssignment);

export default router;
