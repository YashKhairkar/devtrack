import * as issueService from "../services/issueService.js";
import { AppError } from "../utils/AppError.js";
import {
  validateCreateIssue,
  validateListQuery,
  validateUpdateIssue,
} from "../validators/issueValidator.js";

export async function listIssues(req, res, next) {
  try {
    const query = validateListQuery(req.query);
    const issues = await issueService.listIssues(query);

    res.status(200).json({
      data: issues,
      meta: {
        total: issues.length,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getIssueStats(_req, res, next) {
  try {
    const stats = await issueService.getIssueStats();
    res.status(200).json({ data: stats });
  } catch (error) {
    next(error);
  }
}

export async function getIssueById(req, res, next) {
  try {
    const issue = await issueService.getIssueById(req.params.id);
    if (!issue) {
      throw new AppError(404, "NOT_FOUND", `Issue not found: ${req.params.id}`);
    }

    res.status(200).json({ data: issue });
  } catch (error) {
    next(error);
  }
}

export async function createIssue(req, res, next) {
  try {
    const payload = validateCreateIssue(req.body);
    const issue = await issueService.createIssue(payload);

    res.status(201).json({ data: issue });
  } catch (error) {
    next(error);
  }
}

export async function updateIssue(req, res, next) {
  try {
    const updates = validateUpdateIssue(req.body);
    const issue = await issueService.updateIssue(req.params.id, updates);

    if (!issue) {
      throw new AppError(404, "NOT_FOUND", `Issue not found: ${req.params.id}`);
    }

    res.status(200).json({ data: issue });
  } catch (error) {
    next(error);
  }
}

export async function deleteIssue(req, res, next) {
  try {
    const deleted = await issueService.deleteIssue(req.params.id);
    if (!deleted) {
      throw new AppError(404, "NOT_FOUND", `Issue not found: ${req.params.id}`);
    }

    res.status(200).json({
      data: { id: deleted.id },
      message: "Issue deleted successfully",
    });
  } catch (error) {
    next(error);
  }
}
