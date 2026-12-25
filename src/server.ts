
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);

app.use(express.json());

app.get("/", (_req, res) => {
  res.send("RedBridge API is running!");
});

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "RedBridge server is healthy",
  });
});

app.listen(PORT, () => {
  console.log(`RedBridge server running on port ${PORT}`);
});
