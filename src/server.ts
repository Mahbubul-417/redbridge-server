
import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { connectDB } from "./config/db.js";
import { createAuth } from "./lib/auth.js";
import donationRoutes from "./routes/donation.routes.js";
import userRoutes from "./routes/user.routes.js";
import fundingRoutes from "./routes/funding.routes.js";
import chatbotRoutes from "./routes/chatbot.routes.js";

import {
  authenticate,
  authorizeRoles,
} from "./middleware/auth.middleware.js";

const app = express();

const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);

const startServer = async () => {
  try {
    const db = await connectDB();

    const auth = createAuth(db);

    // BetterAuth routes (Express 5)
    app.all("/api/auth/*splat", toNodeHandler(auth));

    // JSON middleware must come after BetterAuth
    app.use(express.json());

    app.use("/api/users", userRoutes);
    app.use("/api/donation-requests", donationRoutes);
    app.use("/api/funding", fundingRoutes);
    app.use("/api/chatbot", chatbotRoutes);

    app.get("/", (_req, res) => {
      res.send("RedBridge API is running");
    });

    app.get("/api/health", (_req, res) => {
      res.json({ success: true, message: "Server is healthy" });
    });

    app.listen(PORT, () => {
      console.log(`RedBridge server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
