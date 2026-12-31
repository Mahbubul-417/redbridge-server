
import { Router } from "express";
import {
    createCheckoutSession,
    verifyCheckoutSession,
    getFundings,
} from "../controllers/funding.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/checkout", authenticate, createCheckoutSession);
router.post("/verify", verifyCheckoutSession);
router.get("/", authenticate, getFundings);

export default router;
