
import type { Request, Response } from "express";
import { connectDB } from "../config/db.js";
import { ObjectId } from "mongodb";

const getUserFilter = (userId: string) => ({
  _id: new ObjectId(userId),
});

// Get logged-in user's profile
export const getMyProfile = async (_req: Request, res: Response) => {
  try {
    const user = res.locals.authUser;
    const db = await connectDB();

    const profile = await db.collection("user").findOne(
      getUserFilter(user.id),
      { projection: { password: 0 } }
    );

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: profile,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch profile",
    });
  }
};

// Update logged-in user's profile
export const updateMyProfile = async (req: Request, res: Response) => {
  try {
    const user = res.locals.authUser;
    const { name, district, upazila, bloodGroup } = req.body;
    const image = req.body.image ?? req.body.avatar;

    const updates: Record<string, string> = {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Name is required",
        });
      }
      updates.name = name.trim();
    }

    if (district !== undefined) {
      if (typeof district !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid district",
        });
      }
      updates.district = district.trim();
    }

    if (upazila !== undefined) {
      if (typeof upazila !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid upazila",
        });
      }
      updates.upazila = upazila.trim();
    }

    if (bloodGroup !== undefined) {
      const validBloodGroups = [
        "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-",
      ];

      if (!validBloodGroups.includes(bloodGroup)) {
        return res.status(400).json({
          success: false,
          message: "Invalid blood group",
        });
      }

      updates.bloodGroup = bloodGroup;
    }

    if (image !== undefined) {
      if (typeof image !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid avatar URL",
        });
      }
      updates.image = image.trim();
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Nothing to update",
      });
    }

    const db = await connectDB();

    const result = await db.collection("user").updateOne(
      getUserFilter(user.id),
      { $set: updates }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }

    const profile = await db.collection("user").findOne(
      getUserFilter(user.id),
      { projection: { password: 0 } }
    );

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: profile,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to update profile",
    });
  }
};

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
      return res.status(403).json({
        success: false,
        message: "Admin access required",
      });
    }

    const { role, status } = req.body;
    const { id } = req.params;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    if (role !== undefined && !["donor", "volunteer", "admin"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role",
      });
    }

    if (status !== undefined && !["active", "blocked"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status",
      });
    }

    if (role === undefined && status === undefined) {
      return res.status(400).json({
        success: false,
        message: "Nothing to update",
      });
    }

    const db = await connectDB();

    const result = await db.collection("user").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          ...(role !== undefined && { role }),
          ...(status !== undefined && { status }),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User updated successfully",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to update user",
    });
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


export const searchDonors = async (req: Request, res: Response) => {
  try {
    const { bloodGroup, district, upazila } = req.query;

    if (
      typeof bloodGroup !== "string" ||
      typeof district !== "string" ||
      typeof upazila !== "string" ||
      !bloodGroup.trim() ||
      !district.trim() ||
      !upazila.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Blood group, district and upazila are required",
      });
    }

    const validBloodGroups = [
      "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-",
    ];

    if (!validBloodGroups.includes(bloodGroup)) {
      return res.status(400).json({
        success: false,
        message: "Invalid blood group",
      });
    }

    const db = await connectDB();

    const donors = await db.collection("user")
      .find({
        role: "donor",
        status: "active",
        bloodGroup,
        district: { $regex: `^${district.trim()}$`, $options: "i" },
        upazila: { $regex: `^${upazila.trim()}$`, $options: "i" },
      })
      .project({
        name: 1,
        image: 1,
        bloodGroup: 1,
        district: 1,
        upazila: 1,
      })
      .toArray();

    return res.status(200).json({
      success: true,
      data: donors,
    });
  } catch (error) {
    console.error("Donor search error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to search donors",
    });
  }
};


export const getDonorLocations = async (_req: Request, res: Response) => {
  try {
    const db = await connectDB();

    const locations = await db.collection("user")
      .find({
        role: "donor",
        status: "active",
        district: { $exists: true, $ne: "" },
        upazila: { $exists: true, $ne: "" },
      })
      .project({
        district: 1,
        upazila: 1,
      })
      .toArray();

    const districts = [...new Set(
      locations.map((user) => user.district as string)
    )].sort();

    const upazilas = [...new Set(
      locations.map((user) => user.upazila as string)
    )].sort();

    return res.status(200).json({
      success: true,
      data: { districts, upazilas },
    });
  } catch (error) {
    console.error("Donor locations error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load donor locations",
    });
  }
};
