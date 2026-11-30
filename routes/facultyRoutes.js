import express from 'express';
import {getAllFaculty,getFacultyById,createFaculty,updateFaculty,deleteFaculty,updateMyProfile} from '../controllers/facultyController.js';
import { validateFaculty } from '../middleware/validationMiddleware.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
const router = express.Router();
router.get('/faculty', protect, authorizeRoles('admin'), getAllFaculty);
router.get('/faculty/:id', protect, authorizeRoles('admin'), getFacultyById);
router.post('/faculty', protect, authorizeRoles('admin'), validateFaculty, createFaculty);
// Faculty can update own profile
router.put('/faculty/me', protect, authorizeRoles('faculty'), updateMyProfile);
// Admin can update another faculty
router.put('/faculty/:id', protect, authorizeRoles('admin'), updateFaculty)
router.delete('/faculty/:id', protect, authorizeRoles('admin'), deleteFaculty);
export default router;