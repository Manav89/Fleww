import express from "express";
import verifyToken from "../middlewares/verifyToken.js";
import requireRole from "../middlewares/requireRole.js";
import { upload } from "../middlewares/multer.js";
import {
  createProperty,
  getProperties,
  getPropertyById,
  updateProperty,
  deleteProperty,
  getHostProperties,
} from "../controllers/propertyController.js";

const router = express.Router();

router.get("/", getProperties);
router.get("/host", verifyToken, getHostProperties);
router.get("/:id", getPropertyById);

// Routes requiring Host privileges
router.post("/", verifyToken, requireRole(["host"]), upload.array("images", 20), createProperty);
router.put("/:id", verifyToken, requireRole(["host"]), upload.array("images", 20), updateProperty);
router.delete(
  "/:id",
  verifyToken,
  requireRole(["host", "admin", "superadmin"]),
  deleteProperty,
);

export default router;
