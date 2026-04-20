import { Router } from "express";
import { handleMessage } from "../controllers/chatController";
import { getAllAgents } from "../services/agentService";

const router = Router();

router.post("/message", handleMessage);

router.get("/agents", (_req, res) => {
  const agents = getAllAgents();
  res.json({ success: true, totalAgents: agents.length, agents });
});

export default router;
