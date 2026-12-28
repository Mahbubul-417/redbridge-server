import { Router } from "express";
import {
  createDonationRequest,
  getPendingDonationRequests,
  getMyDonationRequests,
  getDonationRequestById,
  updateDonationRequest,
  deleteDonationRequest,
  updateDonationStatus,
  getAllDonationRequests,
} from "../controllers/donation.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", getPendingDonationRequests);
router.post("/", authenticate, createDonationRequest);
router.get("/my", authenticate, getMyDonationRequests);
router.patch("/:id/status", authenticate, updateDonationStatus);
router.get("/all", authenticate, getAllDonationRequests);
router.get("/:id", authenticate, getDonationRequestById);
router.patch("/:id", authenticate, updateDonationRequest);
router.delete("/:id", authenticate, deleteDonationRequest);

export default router;