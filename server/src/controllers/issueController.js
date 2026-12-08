import mongoose from 'mongoose';
import Issue, { ISSUE_PRIORITIES, ISSUE_STATUSES } from '../models/Issue.js';

function getUserId(req) {
  return req.user._id || req.user.id;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function findOwnedIssue(id, userId) {
  if (!mongoose.isValidObjectId(id)) {
    return { error: { status: 400, message: 'Invalid issue ID' } };
  }

  const issue = await Issue.findById(id);
  if (!issue) {
    return { error: { status: 404, message: 'Issue not found' } };
  }

  if (issue.user.toString() !== userId.toString()) {
    return { error: { status: 403, message: 'Not authorized to access this issue' } };
  }

  return { issue };
}

/**
 * POST /api/issues
 */
export async function createIssue(req, res, next) {
  try {
    const { title, description, priority, status } = req.body ?? {};

    if (typeof title !== 'string' || typeof description !== 'string') {
      return res.status(400).json({ message: 'Title and description must be valid strings' });
    }

    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    if (!trimmedTitle || !trimmedDescription) {
      return res.status(400).json({ message: 'Title and description are required' });
    }

    if (priority !== undefined && !ISSUE_PRIORITIES.includes(priority)) {
      return res.status(400).json({ message: 'Priority must be one of: Low, Medium, High' });
    }

    if (status !== undefined && !ISSUE_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Status must be one of: Open, In Progress, Resolved' });
    }

    const issue = await Issue.create({
      title: trimmedTitle,
      description: trimmedDescription,
      ...(priority !== undefined && { priority }),
      ...(status !== undefined && { status }),
      user: getUserId(req),
    });

    return res.status(201).json({ issue });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/issues
 */
export async function getIssues(req, res, next) {
  try {
    const { search, status, priority } = req.query ?? {};
    const filter = { user: getUserId(req) };

    if (typeof search === 'string' && search.trim()) {
      filter.title = { $regex: escapeRegex(search.trim()), $options: 'i' };
    }

    if (typeof status === 'string' && status.trim()) {
      const normalizedStatus = status.trim();
      if (!ISSUE_STATUSES.includes(normalizedStatus)) {
        return res.status(400).json({ message: 'Status must be one of: Open, In Progress, Resolved' });
      }
      filter.status = normalizedStatus;
    }

    if (typeof priority === 'string' && priority.trim()) {
      const normalizedPriority = priority.trim();
      if (!ISSUE_PRIORITIES.includes(normalizedPriority)) {
        return res.status(400).json({ message: 'Priority must be one of: Low, Medium, High' });
      }
      filter.priority = normalizedPriority;
    }

    const issues = await Issue.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({ issues });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/issues/:id
 */
export async function updateIssue(req, res, next) {
  try {
    const { issue, error } = await findOwnedIssue(req.params.id, getUserId(req));
    if (error) {
      return res.status(error.status).json({ message: error.message });
    }

    const { title, description, priority, status } = req.body ?? {};
    let hasUpdates = false;

    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ message: 'Title must be a non-empty string' });
      }
      issue.title = title.trim();
      hasUpdates = true;
    }

    if (description !== undefined) {
      if (typeof description !== 'string' || !description.trim()) {
        return res.status(400).json({ message: 'Description must be a non-empty string' });
      }
      issue.description = description.trim();
      hasUpdates = true;
    }

    if (priority !== undefined) {
      if (!ISSUE_PRIORITIES.includes(priority)) {
        return res.status(400).json({ message: 'Priority must be one of: Low, Medium, High' });
      }
      issue.priority = priority;
      hasUpdates = true;
    }

    if (status !== undefined) {
      if (!ISSUE_STATUSES.includes(status)) {
        return res.status(400).json({ message: 'Status must be one of: Open, In Progress, Resolved' });
      }
      issue.status = status;
      hasUpdates = true;
    }

    if (!hasUpdates) {
      return res.status(400).json({ message: 'Provide at least one field to update' });
    }

    const updatedIssue = await issue.save();
    return res.status(200).json({ issue: updatedIssue });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/issues/:id
 */
export async function deleteIssue(req, res, next) {
  try {
    const { issue, error } = await findOwnedIssue(req.params.id, getUserId(req));
    if (error) {
      return res.status(error.status).json({ message: error.message });
    }

    await issue.deleteOne();
    return res.status(200).json({ message: 'Issue deleted successfully' });
  } catch (err) {
    next(err);
  }
}
