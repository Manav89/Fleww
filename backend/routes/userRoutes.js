// routes/userRoutes.js
import express from "express";
import { toggleRole } from "../controllers/userController.js";
import { protect } from "../middlewares/authMiddleware.js"; // <--- MAKE SURE THIS IS EXACT

const router = express.Router();

router.put("/toggle-role", protect, toggleRole);

export default router;