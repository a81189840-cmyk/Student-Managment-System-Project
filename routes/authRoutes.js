import express from "express";
import { registerUser, loginUser, getCurrentUser, updateCurrentUser, changePassword } from "../controllers/authControllers.js";
import { protect } from "../middleware/authMiddleware.js";
import { authRateLimiter } from "../middleware/securityMiddleware.js";
import { validateRegistration } from "../middleware/validationMiddleware.js";

const router = express.Router();
router.post("/register", authRateLimiter, validateRegistration, registerUser);
router.post("/login", authRateLimiter, loginUser);
router.get("/me", protect, getCurrentUser);
router.put("/me", protect, updateCurrentUser);
router.put("/change-password", protect, changePassword);

export default router;