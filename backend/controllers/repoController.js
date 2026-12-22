const Repository = require("../models/repoModel");
const User = require("../models/userModel");
const Issue = require("../models/issueModel");
const Activity = require("../models/activityModel");

const repositoryQuery = () => Repository.find().populate("owner", "username").populate("issues");

async function createRepository(req, res) {
  const { name, description = "", visibility = true } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: "Repository name is required" });
  try {
    const repository = await Repository.create({ name: name.trim(), description: description.trim(), visibility, owner: req.user.id });
    await User.findByIdAndUpdate(req.user.id, { $addToSet: { repositories: repository._id } });
    await Activity.create({ user: req.user.id, repository: repository._id, type: "repository", message: `Created repository ${repository.name}` });
    return res.status(201).json({ message: "Repository created", repository });
  } catch (err) { return res.status(err.code === 11000 ? 409 : 400).json({ error: err.code === 11000 ? "Repository name is already in use" : "Unable to create repository" }); }
}
async function getAllRepositories(req, res) { return res.json(await Repository.find({ visibility: true }).populate("owner", "username")); }
async function fetchRepositoryById(req, res) {
  try {
    const repository = await Repository.findById(req.params.id).populate("owner", "username").populate("issues");
    if (!repository) return res.status(404).json({ error: "Repository not found" });
    if (!repository.visibility && (!req.user || repository.owner._id.toString() !== req.user.id)) return res.status(403).json({ error: "This repository is private" });
    return res.json(repository);
  } catch { return res.status(400).json({ error: "Invalid repository ID" }); }
}
async function fetchRepositoryByName(req, res) { return res.json(await Repository.findOne({ name: req.params.name }).populate("owner", "username").populate("issues")); }
async function fetchRepositoriesForCurrentUser(req, res) {
  if (req.params.userID !== req.user.id) return res.status(403).json({ error: "You can only view your own repositories here" });
  return res.json({ repositories: await Repository.find({ owner: req.user.id }).sort({ updatedAt: -1 }) });
}
async function updateRepositoryById(req, res) {
  const repository = req.repository;
  const { content, description, name } = req.body;
  if (typeof description === "string") repository.description = description;
  if (typeof name === "string" && name.trim()) repository.name = name.trim();
  if (typeof content === "string" && content.trim()) repository.content.push(content);
  try { return res.json({ message: "Repository updated", repository: await repository.save() }); }
  catch (err) { return res.status(err.code === 11000 ? 409 : 400).json({ error: "Unable to update repository" }); }
}
async function toggleVisibilityById(req, res) { req.repository.visibility = !req.repository.visibility; return res.json({ repository: await req.repository.save() }); }
async function deleteRepositoryById(req, res) {
  const repository = req.repository;
  await Issue.deleteMany({ repository: repository._id });
  await User.updateMany({}, { $pull: { repositories: repository._id, starRepos: repository._id } });
  await repository.deleteOne();
  return res.json({ message: "Repository deleted" });
}
async function toggleStar(req, res) {
  const repository = await Repository.findById(req.params.id);
  if (!repository) return res.status(404).json({ error: "Repository not found" });
  const user = await User.findById(req.user.id);
  const exists = user.starRepos.some((id) => id.equals(repository._id));
  await User.findByIdAndUpdate(req.user.id, exists ? { $pull: { starRepos: repository._id } } : { $addToSet: { starRepos: repository._id } });
  if (!exists) await Activity.create({ user: req.user.id, repository: repository._id, type: "star", message: `Starred ${repository.name}` });
  return res.json({ starred: !exists });
}
module.exports = { createRepository, getAllRepositories, fetchRepositoryById, fetchRepositoryByName, fetchRepositoriesForCurrentUser, updateRepositoryById, toggleVisibilityById, deleteRepositoryById, toggleStar };
