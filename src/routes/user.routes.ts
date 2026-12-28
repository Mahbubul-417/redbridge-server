import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { getAllUsers, updateUser } from "../controllers/user.controller.js";

const router = Router();

router.get("/", authenticate, getAllUsers);
router.patch("/:id", authenticate, updateUser);

export default router;