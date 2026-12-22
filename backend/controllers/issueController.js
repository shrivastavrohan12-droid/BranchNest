const Issue = require("../models/issueModel");
const Repository = require("../models/repoModel");
const Activity = require("../models/activityModel");

async function createIssue(req, res) {
  const { title, description, repositoryId } = req.body;
  if (!title || !repositoryId) return res.status(400).json({ error: "Title and repository are required" });
  try {
    const repository = await Repository.findById(repositoryId);
    if (!repository) return res.status(404).json({ error: "Repository not found" });
    const issue = await Issue.create({ title: title.trim(), description: (description || "").trim(), repository: repository._id });
    await Repository.findByIdAndUpdate(repository._id, { $addToSet: { issues: issue._id } });
    await Activity.create({ user: req.user.id, repository: repository._id, type: "issue", message: `Opened issue: ${issue.title}` });
    return res.status(201).json(issue);
  } catch { return res.status(400).json({ error: "Unable to create issue" }); }
}
async function updateIssueById(req, res) {
  const issue = await Issue.findById(req.params.id).populate("repository");
  if (!issue) return res.status(404).json({ error: "Issue not found" });
  if (issue.repository.owner.toString() !== req.user.id) return res.status(403).json({ error: "Only the repository owner can update issues" });
  ["title", "description", "status"].forEach((field) => { if (req.body[field] !== undefined) issue[field] = req.body[field]; });
  return res.json(await issue.save());
}
async function deleteIssueById(req, res) {
  const issue = await Issue.findById(req.params.id).populate("repository");
  if (!issue) return res.status(404).json({ error: "Issue not found" });
  if (issue.repository.owner.toString() !== req.user.id) return res.status(403).json({ error: "Only the repository owner can delete issues" });
  await Repository.findByIdAndUpdate(issue.repository._id, { $pull: { issues: issue._id } });
  await issue.deleteOne();
  return res.json({ message: "Issue deleted" });
}
async function getAllIssues(req, res) {
  const filter = req.query.repositoryId ? { repository: req.query.repositoryId } : {};
  return res.json(await Issue.find(filter).sort({ createdAt: -1 }));
}
async function getIssueById(req, res) {
  const issue = await Issue.findById(req.params.id);
  if (!issue) return res.status(404).json({ error: "Issue not found" });
  return res.json(issue);
}
module.exports = { createIssue, updateIssueById, deleteIssueById, getAllIssues, getIssueById };
