const mongoose = require("mongoose");
const Repository = require("../models/repoModel");
const User = require("../models/userModel");
const Issue = require("../models/issueModel");
const Activity = require("../models/activityModel");
const asyncHandler = require("../utils/asyncHandler");

function canAccessRepository(repository, userId) {
  if (!repository) return false;
  if (repository.visibility) return true;
  if (!userId) return false;
  const ownerId = repository.owner?._id ? repository.owner._id.toString() : repository.owner?.toString();
  return ownerId === userId;
}

const createRepository = asyncHandler(async (req, res) => {
  const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
  const description = typeof req.body.description === "string" ? req.body.description.trim() : "";
  const visibility = req.body.visibility === undefined ? true : Boolean(req.body.visibility);

  if (!name) {
    return res.status(400).json({ error: "Repository name is required" });
  }

  try {
    const repository = await Repository.create({
      name,
      description,
      visibility,
      owner: req.user.id,
    });
    await User.findByIdAndUpdate(req.user.id, { $addToSet: { repositories: repository._id } });
    await Activity.create({
      user: req.user.id,
      repository: repository._id,
      type: "repository",
      message: `Created repository ${repository.name}`,
    });

    return res.status(201).json({ message: "Repository created", repository });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: "Repository name is already in use" });
    }
    return res.status(400).json({ error: "Unable to create repository" });
  }
});

const getAllRepositories = asyncHandler(async (req, res) => {
  const repositories = await Repository.find({ visibility: true })
    .populate("owner", "username")
    .sort({ updatedAt: -1 });
  return res.json(repositories);
});

const fetchRepositoryById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid repository ID" });
  }

  const repository = await Repository.findById(req.params.id)
    .populate("owner", "username")
    .populate("issues");

  if (!repository) {
    return res.status(404).json({ error: "Repository not found" });
  }
  if (!canAccessRepository(repository, req.user?.id)) {
    return res.status(403).json({ error: "This repository is private" });
  }

  const [starCount, currentUser] = await Promise.all([
    User.countDocuments({ starRepos: repository._id }),
    req.user?.id ? User.findById(req.user.id).select("starRepos") : null,
  ]);
  const isStarred = Boolean(currentUser?.starRepos?.some((id) => id.equals(repository._id)));

  return res.json({
    ...repository.toObject(),
    starCount,
    isStarred,
  });
});

const fetchRepositoryByName = asyncHandler(async (req, res) => {
  const repository = await Repository.findOne({ name: req.params.name })
    .populate("owner", "username")
    .populate("issues");

  if (!repository) {
    return res.status(404).json({ error: "Repository not found" });
  }
  if (!canAccessRepository(repository, req.user?.id)) {
    return res.status(403).json({ error: "This repository is private" });
  }

  return res.json(repository);
});

const fetchRepositoriesForCurrentUser = asyncHandler(async (req, res) => {
  if (req.params.userID !== req.user.id) {
    return res.status(403).json({ error: "You can only view your own repositories here" });
  }

  const repositories = await Repository.find({ owner: req.user.id }).sort({ updatedAt: -1 });
  return res.json({ repositories });
});

const updateRepositoryById = asyncHandler(async (req, res) => {
  const repository = req.repository;
  const { content, description, name, visibility } = req.body;

  if (typeof description === "string") {
    repository.description = description.trim();
  }
  if (name !== undefined) {
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ error: "Repository name cannot be empty" });
    }
    repository.name = name.trim();
  }
  if (typeof visibility === "boolean") {
    repository.visibility = visibility;
  }
  if (typeof content === "string" && content.trim()) {
    repository.content.push(content.trim());
  }

  try {
    const saved = await repository.save();
    return res.json({ message: "Repository updated", repository: saved });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: "Repository name is already in use" });
    }
    return res.status(400).json({ error: "Unable to update repository" });
  }
});

const toggleVisibilityById = asyncHandler(async (req, res) => {
  req.repository.visibility = !req.repository.visibility;
  return res.json({ repository: await req.repository.save() });
});

const deleteRepositoryById = asyncHandler(async (req, res) => {
  const repository = req.repository;
  await Issue.deleteMany({ repository: repository._id });
  await User.updateMany({}, { $pull: { repositories: repository._id, starRepos: repository._id } });
  await Activity.deleteMany({ repository: repository._id });
  await repository.deleteOne();
  return res.json({ message: "Repository deleted" });
});

const toggleStar = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid repository ID" });
  }

  const [repository, user] = await Promise.all([
    Repository.findById(req.params.id),
    User.findById(req.user.id),
  ]);

  if (!repository) {
    return res.status(404).json({ error: "Repository not found" });
  }
  if (!canAccessRepository(repository, req.user.id)) {
    return res.status(403).json({ error: "This repository is private" });
  }
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  const exists = user.starRepos.some((id) => id.equals(repository._id));
  await User.findByIdAndUpdate(
    req.user.id,
    exists ? { $pull: { starRepos: repository._id } } : { $addToSet: { starRepos: repository._id } }
  );

  if (!exists) {
    await Activity.create({
      user: req.user.id,
      repository: repository._id,
      type: "star",
      message: `Starred ${repository.name}`,
    });
  }

  const starCount = await User.countDocuments({ starRepos: repository._id });
  return res.json({ starred: !exists, starCount });
});

module.exports = {
  createRepository,
  getAllRepositories,
  fetchRepositoryById,
  fetchRepositoryByName,
  fetchRepositoriesForCurrentUser,
  updateRepositoryById,
  toggleVisibilityById,
  deleteRepositoryById,
  toggleStar,
};
