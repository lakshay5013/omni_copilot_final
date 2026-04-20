import { Router } from "express";
import { getAllAgents } from "../services/agentService";

const router = Router();

router.get("/", (_req, res) => {
  res.json({ success: true, agents: getAllAgents() });
});

export default router;
