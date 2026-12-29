import type { Request, Response } from "express";
import { connectDB } from "../config/db.js";
import { ObjectId } from "mongodb";

export const getAllUsers = async (_req: Request, res: Response) => {
  try {
    const user = res.locals.authUser;

    if (user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access required",
      });
    }

    const db = await connectDB();

    const users = await db.collection("user")
      .find()
      .project({ password: 0 })
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      data: users,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch users",
    });
  }
};
export const updateUser = async (req: Request, res: Response) => {
  try {
    if (res.locals.authUser.role !== "admin") {
      return res.status(403).json({ success: false, message: "Admin access required" });
    }

    const { role, status } = req.body;
    const { id } = req.params;

    if (typeof id !== "string") {
      return res.status(400).json({ success: false, message: "Invalid user ID" });
    }

    if (role !== undefined && !["donor", "volunteer", "admin"].includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid role" });
    }

    if (status !== undefined && !["active", "blocked"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }

    if (role === undefined && status === undefined) {
      return res.status(400).json({ success: false, message: "Nothing to update" });
    }

    const db = await connectDB();
    const result = await db.collection("user").updateOne(
     { _id: new ObjectId(id) },
      { $set: { ...(role !== undefined && { role }), ...(status !== undefined && { status }) } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({ success: true, message: "User updated successfully" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to update user" });
  }
  
};

export const getDashboardStats = async (_req: Request, res: Response) => {
  try {
    const user = res.locals.authUser;

    if (user.role !== "admin" && user.role !== "volunteer") {
      return res.status(403).json({
        success: false,
        message: "You do not have permission",
      });
    }

    const db = await connectDB();

    const totalDonors = await db.collection("user").countDocuments({
      role: "donor",
    });

    const totalDonationRequests = await db
      .collection("donationRequests")
      .countDocuments();

    const fundingResult = await db.collection("fundings").aggregate([
      {
        $group: {
          _id: null,
          totalFunding: { $sum: "$amount" },
        },
      },
    ]).toArray();

    return res.status(200).json({
      success: true,
      data: {
        totalDonors,
        totalDonationRequests,
        totalFunding: fundingResult[0]?.totalFunding || 0,
      },
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get dashboard statistics",
    });
  }
};