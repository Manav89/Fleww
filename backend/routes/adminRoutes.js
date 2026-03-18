  import express from "express";
import { protect, admin, superAdmin } from "../middlewares/authMiddleware.js";
import {
  getAllUsers,
  getPendingHosts,
  approveHost,
  promoteToAdmin,
  demoteUser,
  deleteUser
} from "../controllers/adminController.js";

const router = express.Router();

// Apply general protection
router.use(protect);

// MANAGERS (Admins) can see users and approve hosts
router.get("/users", admin, getAllUsers);
router.get("/pending-hosts", admin, getPendingHosts);
router.put("/approve-host/:id", admin, approveHost);

// ONLY THE BOSS (SuperAdmin) can change roles to Admin or Demote
router.put("/promote-admin/:id", superAdmin, promoteToAdmin);
router.put("/demote-user/:id", superAdmin, demoteUser);
router.delete("/user/:id", superAdmin, deleteUser);

export default router;
