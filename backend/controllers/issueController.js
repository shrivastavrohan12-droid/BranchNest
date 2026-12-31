const mongoose = require("mongoose");
const Issue = require("../models/issueModel");
const Repository = require("../models/repoModel");
const Activity = require("../models/activityModel");
const asyncHandler = require("../utils/asyncHandler");

function canAccessRepository(repository, userId) {
  if (!repository) return false;
  if (repository.visibility) return true;
  return repository.owner.toString() === userId;
}

const createIssue = asyncHandler(async (req, res) => {
  const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
  const description = typeof req.body.description === "string" ? req.body.description.trim() : "";
  const { repositoryId } = req.body;

  if (!title || !mongoose.isValidObjectId(repositoryId)) {
    return res.status(400).json({ error: "Title and a valid repository ID are required" });
  }

  const repository = await Repository.findById(repositoryId);
  if (!repository) {
    return res.status(404).json({ error: "Repository not found" });
  }
  if (!canAccessRepository(repository, req.user.id)) {
    return res.status(403).json({ error: "You cannot open issues on a private repository you do not own" });
  }

  const issue = await Issue.create({
    title,
    description,
    repository: repository._id,
  });
  await Repository.findByIdAndUpdate(repository._id, { $addToSet: { issues: issue._id } });
  await Activity.create({
    user: req.user.id,
    repository: repository._id,
    type: "issue",
    message: `Opened issue: ${issue.title}`,
  });

  return res.status(201).json(issue);
});

const updateIssueById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid issue ID" });
  }

  const issue = await Issue.findById(req.params.id).populate("repository");
  if (!issue || !issue.repository) {
    return res.status(404).json({ error: "Issue not found" });
  }
  if (issue.repository.owner.toString() !== req.user.id) {
    return res.status(403).json({ error: "Only the repository owner can update issues" });
  }

  if (req.body.title !== undefined) {
    if (typeof req.body.title !== "string" || !req.body.title.trim()) {
      return res.status(400).json({ error: "Issue title cannot be empty" });
    }
    issue.title = req.body.title.trim();
  }
  if (req.body.description !== undefined) {
    issue.description = typeof req.body.description === "string" ? req.body.description.trim() : "";
  }
  if (req.body.status !== undefined) {
    if (!["open", "closed"].includes(req.body.status)) {
      return res.status(400).json({ error: "Issue status must be 'open' or 'closed'" });
    }
    issue.status = req.body.status;
  }

  return res.json(await issue.save());
});

const deleteIssueById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid issue ID" });
  }

  const issue = await Issue.findById(req.params.id).populate("repository");
  if (!issue || !issue.repository) {
    return res.status(404).json({ error: "Issue not found" });
  }
  if (issue.repository.owner.toString() !== req.user.id) {
    return res.status(403).json({ error: "Only the repository owner can delete issues" });
  }

  await Repository.findByIdAndUpdate(issue.repository._id, { $pull: { issues: issue._id } });
  await issue.deleteOne();
  return res.json({ message: "Issue deleted" });
});

const getAllIssues = asyncHandler(async (req, res) => {
  if (req.query.repositoryId) {
    if (!mongoose.isValidObjectId(req.query.repositoryId)) {
      return res.status(400).json({ error: "Invalid repository ID" });
    }
    const repository = await Repository.findById(req.query.repositoryId);
    if (!repository) {
      return res.status(404).json({ error: "Repository not found" });
    }
    if (!canAccessRepository(repository, req.user.id)) {
      return res.status(403).json({ error: "This repository is private" });
    }
    const issues = await Issue.find({ repository: repository._id }).sort({ createdAt: -1 });
    return res.json(issues);
  }

  const accessibleRepos = await Repository.find({
    $or: [{ visibility: true }, { owner: req.user.id }],
  }).select("_id");
  const repoIds = accessibleRepos.map((repo) => repo._id);

  const issues = await Issue.find({ repository: { $in: repoIds } }).sort({ createdAt: -1 });
  return res.json(issues);
});

const getIssueById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid issue ID" });
  }

  const issue = await Issue.findById(req.params.id).populate("repository", "name visibility owner");
  if (!issue || !issue.repository) {
    return res.status(404).json({ error: "Issue not found" });
  }
  if (!canAccessRepository(issue.repository, req.user.id)) {
    return res.status(403).json({ error: "This repository is private" });
  }

  return res.json(issue);
});

module.exports = {
  createIssue,
  updateIssueById,
  deleteIssueById,
  getAllIssues,
  getIssueById,
};
