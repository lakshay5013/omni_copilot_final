import cors from "cors";
import { config } from "dotenv";
import express from "express";
import http from "http";
import mongoose from "mongoose";
import { Server } from "socket.io";
import { errorHandler } from "./middleware/errorHandler";
import { logger } from "./middleware/logger";
import agentRoutes from "./routes/agentRoutes";
import authRoutes from "./routes/authRoutes";
import chatRoutes from "./routes/chatRoutes";
import fileRoutes from "./routes/fileRoutes";
import newsRoutes from "./routes/newsRoutes";

config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
const PORT = Number(process.env.PORT || 5000);

app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use(logger);

app.use("/api/chat", chatRoutes);
app.use("/api/agents", agentRoutes);
app.use("/api/files", fileRoutes);
app.use("/api/news", newsRoutes);
app.use("/auth", authRoutes);

app.get("/api/health", (_req, res) => {
  res.json({ status: "Server running" });
});

app.use(errorHandler);

io.on("connection", (socket) => {
  socket.emit("system", { message: "Connected to Omni AI socket" });

  socket.on("chat:message", (payload) => {
    io.emit("chat:message", payload);
  });
});

async function start(): Promise<void> {
  const mongoUri = process.env.MONGODB_URI;

  if (mongoUri) {
    try {
      await mongoose.connect(mongoUri);
      console.log("MongoDB connected");
    } catch (error) {
      console.warn("MongoDB connection failed, continuing without DB", error);
    }
  }

  server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

void start();
