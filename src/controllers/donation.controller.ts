
import type { Request, Response } from "express";
import { ObjectId } from "mongodb";
import { connectDB } from "../config/db.js";
import type { DonationRequest } from "../types/donation-request.js";

const getCollection = async () => {
  const db = await connectDB();
  return db.collection<DonationRequest>("donationRequests");
};

const validBloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

// Create donation request
export const createDonationRequest = async (req: Request, res: Response) => {
  try {
    const user = res.locals.authUser;

    if (user.role !== "donor") {
      return res.status(403).json({ success: false, message: "Only donors can create requests" });
    }

    const {
      recipientName, recipientDistrict, recipientUpazila, hospitalName,
      fullAddress, bloodGroup, donationDate, donationTime, requestMessage,
    } = req.body;

    const fields = [
      recipientName, recipientDistrict, recipientUpazila, hospitalName,
      fullAddress, bloodGroup, donationDate, donationTime, requestMessage,
    ];

    if (fields.some((field) => typeof field !== "string" || !field.trim())) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

    if (!validBloodGroups.includes(bloodGroup)) {
      return res.status(400).json({ success: false, message: "Invalid blood group" });
    }

    if (requestMessage.trim().length < 10) {
      return res.status(400).json({ success: false, message: "Request message must be at least 10 characters" });
    }

    const donationRequest: DonationRequest = {
      requesterId: user.id,
      requesterName: user.name,
      requesterEmail: user.email,
      recipientName: recipientName.trim(),
      recipientDistrict: recipientDistrict.trim(),
      recipientUpazila: recipientUpazila.trim(),
      hospitalName: hospitalName.trim(),
      fullAddress: fullAddress.trim(),
      bloodGroup,
      donationDate,
      donationTime,
      requestMessage: requestMessage.trim(),
      status: "pending",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await (await getCollection()).insertOne(donationRequest);

    return res.status(201).json({
      success: true,
      message: "Donation request created successfully",
      data: { ...donationRequest, _id: result.insertedId },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to create donation request" });
  }
};

// Public pending requests
export const getPendingDonationRequests = async (_req: Request, res: Response) => {
  try {
    const requests = await (await getCollection())
      .find({ status: "pending" })
      .sort({ createdAt: -1 })
      .toArray();

    const data = requests.map(({ _id, recipientName, recipientDistrict, recipientUpazila, hospitalName, bloodGroup, donationDate, donationTime, status }) => ({
      _id, recipientName, recipientDistrict, recipientUpazila,
      hospitalName, bloodGroup, donationDate, donationTime, status,
    }));

    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to fetch requests" });
  }
};

// Donor's own requests
// Get logged-in user's own requests
export const getMyDonationRequests = async (_req: Request, res: Response) => {
  try {
    const user = res.locals.authUser;

    const data = await (await getCollection())
      .find({ requesterId: user.id })
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch requests",
    });
  }
};

// Get request by ID
export const getDonationRequestById = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid request ID" });
    }

    const data = await (await getCollection()).findOne({ _id: new ObjectId(id) });

    if (!data) {
      return res.status(404).json({ success: false, message: "Request not found" });
    }

    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to fetch request" });
  }
};

// Update request
export const updateDonationRequest = async (req: Request, res: Response) => {
  try {
    const user = res.locals.authUser;
    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid request ID" });
    }

    const collection = await getCollection();
    const request = await collection.findOne({ _id: new ObjectId(id) });

    if (!request) {
      return res.status(404).json({ success: false, message: "Request not found" });
    }

    if (user.role !== "admin" && (user.role !== "donor" || request.requesterId !== user.id)) {
      return res.status(403).json({ success: false, message: "Permission denied" });
    }

    if (user.role === "donor" && request.status !== "pending") {
      return res.status(403).json({ success: false, message: "Only pending requests can be edited" });
    }

    const {
      recipientName, recipientDistrict, recipientUpazila, hospitalName,
      fullAddress, bloodGroup, donationDate, donationTime, requestMessage,
    } = req.body;

    const fields = {
      recipientName, recipientDistrict, recipientUpazila, hospitalName,
      fullAddress, bloodGroup, donationDate, donationTime, requestMessage,
    };

    if (Object.values(fields).some((value) => typeof value !== "string" || !value.trim())) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

    if (!validBloodGroups.includes(bloodGroup)) {
      return res.status(400).json({ success: false, message: "Invalid blood group" });
    }

    await collection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          ...Object.fromEntries(
            Object.entries(fields).map(([key, value]) => [key, value.trim()])
          ),
          updatedAt: new Date(),
        },
      }
    );

    return res.status(200).json({ success: true, message: "Request updated successfully" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to update request" });
  }
};

// Delete request
export const deleteDonationRequest = async (req: Request, res: Response) => {
  try {
    const user = res.locals.authUser;
    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid request ID" });
    }

    const collection = await getCollection();
    const request = await collection.findOne({ _id: new ObjectId(id) });

    if (!request) {
      return res.status(404).json({ success: false, message: "Request not found" });
    }

    if (user.role !== "admin" && (user.role !== "donor" || request.requesterId !== user.id)) {
      return res.status(403).json({ success: false, message: "Permission denied" });
    }

    if (user.role === "donor" && request.status !== "pending") {
      return res.status(403).json({ success: false, message: "Only pending requests can be deleted" });
    }

    await collection.deleteOne({ _id: new ObjectId(id) });

    return res.status(200).json({ success: true, message: "Request deleted successfully" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to delete request" });
  }
};

// Update donation status

export const updateDonationStatus = async (req: Request, res: Response) => {
  try {
    const user = res.locals.authUser;
    const id = req.params.id;
    const { status } = req.body;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request ID",
      });
    }

    const collection = await getCollection();
    const request = await collection.findOne({ _id: new ObjectId(id) });

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Request not found",
      });
    }

    if (user.role === "donor") {
      if (status === "inprogress") {
        if (user.status !== "active") {
          return res.status(403).json({
            success: false,
            message: "Your account is blocked",
          });
        }

        if (request.requesterId === user.id) {
          return res.status(403).json({
            success: false,
            message: "You cannot donate to your own request",
          });
        }

        if (request.status !== "pending") {
          return res.status(403).json({
            success: false,
            message: "This request is no longer available",
          });
        }
      } else if (
        request.requesterId !== user.id ||
        request.status !== "inprogress" ||
        !["done", "canceled"].includes(status)
      ) {
        return res.status(403).json({
          success: false,
          message: "You cannot make this status change",
        });
      }
    } else if (!["admin", "volunteer"].includes(user.role)) {
      return res.status(403).json({
        success: false,
        message: "Permission denied",
      });
    } else if (!["pending", "inprogress", "done", "canceled"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status",
      });
    }

    const result = await collection.updateOne(
      {
        _id: new ObjectId(id),
        ...(user.role === "donor" && status === "inprogress"
          ? { status: "pending" }
          : {}),
      },
      {
        $set: {
          status,
          updatedAt: new Date(),
        },
      }
    );

    if (result.modifiedCount === 0) {
      return res.status(409).json({
        success: false,
        message: "Request status could not be updated",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Status updated successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to update status",
    });
  }
};

export const getAllDonationRequests = async (_req: Request, res: Response) => {
  try {
    const user = res.locals.authUser;

    if (!["admin", "volunteer"].includes(user.role)) {
      return res.status(403).json({
        success: false,
        message: "Permission denied",
      });
    }

    const data = await (await getCollection())
      .find()
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch donation requests",
    });
  }
};