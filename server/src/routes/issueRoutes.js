import { Router } from "express";
import {
  createIssue,
  deleteIssue,
  getIssueById,
  getIssueStats,
  listIssues,
  updateIssue,
} from "../controllers/issueController.js";
import { validateObjectId } from "../middleware/validateObjectId.js";

const router = Router();

// Register static routes before parameterized /:id routes so "stats" is never parsed as an ObjectId.
router.get("/stats", getIssueStats);

router.get("/", listIssues);
router.post("/", createIssue);

router.get("/:id", validateObjectId, getIssueById);
router.patch("/:id", validateObjectId, updateIssue);
router.delete("/:id", validateObjectId, deleteIssue);

export default router;
