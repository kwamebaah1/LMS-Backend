import { Router } from "express";
import { getAllUsers, getUserById } from "../controllers/users.controller";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

// Protected: only authenticated users can access
router.get("/", requireAuth, getAllUsers);
router.get("/:id", requireAuth, getUserById);

export default router;
