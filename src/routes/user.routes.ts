
import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import {
  getAllUsers,
  updateUser,
  getDashboardStats,
  getMyProfile,
  updateMyProfile,
} from "../controllers/user.controller.js";

const router = Router();

router.get("/profile", authenticate, getMyProfile);
router.patch("/profile", authenticate, updateMyProfile);

router.get("/", authenticate, getAllUsers);
router.get("/stats", authenticate, getDashboardStats);
router.patch("/:id", authenticate, updateUser);

export default router;
