import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import {
  getAllUsers,
  updateUser,
  getDashboardStats,
} from "../controllers/user.controller.js";

const router = Router();

router.get("/", authenticate, getAllUsers);
router.get("/stats", authenticate, getDashboardStats);
router.patch("/:id", authenticate, updateUser);

export default router;