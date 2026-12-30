
import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import {
  getAllUsers,
  updateUser,
  getDashboardStats,
  getMyProfile,
  updateMyProfile,
  searchDonors,
  getDonorLocations,
} from "../controllers/user.controller.js";

const router = Router();

// Public routes
router.get("/search", searchDonors);
router.get("/locations", getDonorLocations);

// Protected profile routes
router.get("/profile", authenticate, getMyProfile);
router.patch("/profile", authenticate, updateMyProfile);

// Protected user management routes
router.get("/", authenticate, getAllUsers);
router.get("/stats", authenticate, getDashboardStats);
router.patch("/:id", authenticate, updateUser);

export default router;
