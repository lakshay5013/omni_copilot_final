import { Router } from "express";
import {
  googleAuthDisconnect,
  googleAuthStatus,
  handleGoogleCallback,
  startGoogleAuth
} from "../controllers/authController";

const router = Router();

router.get("/google", startGoogleAuth);
router.get("/google/callback", handleGoogleCallback);
router.get("/google/status", googleAuthStatus);
router.post("/google/disconnect", googleAuthDisconnect);

export default router;
