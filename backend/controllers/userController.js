const bcrypt = require("bcryptjs");
const User = require("../models/userModel");
const Repository = require("../models/repoModel");
const Activity = require("../models/activityModel");
const { signToken } = require("../utils/token");

function publicUser(user) {
  return { id: user._id, username: user.username, email: user.email, repositories: user.repositories, followedUsers: user.followedUsers, starRepos: user.starRepos, createdAt: user.createdAt };
}
function tokenFor(user) { return signToken({ id: user._id.toString() }); }

async function signup(req, res) {
  const { username, password, email } = req.body;
  if (!username || !email || !password || password.length < 6) return res.status(400).json({ error: "Username, email, and a password of at least 6 characters are required" });
  try {
    const existing = await User.findOne({ $or: [{ username: username.trim() }, { email: email.toLowerCase().trim() }] });
    if (existing) return res.status(409).json({ error: "Username or email is already in use" });
    const user = await User.create({ username: username.trim(), email: email.toLowerCase().trim(), password: await bcrypt.hash(password, 12) });
    return res.status(201).json({ token: tokenFor(user), userId: user._id, user: publicUser(user) });
  } catch (err) {
    console.error("Signup failed:", err.message);
    if (err.code === 11000) return res.status(409).json({ error: "Username or email is already in use" });
    return res.status(500).json({ error: "Unable to create account" });
  }
}
async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: "Email and password are required" });
  try {
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ error: "Invalid email or password" });
    return res.json({ token: tokenFor(user), userId: user._id, user: publicUser(user) });
  } catch (err) {
    console.error("Login failed:", err.message);
    return res.status(500).json({ error: "Unable to sign in" });
  }
}
async function getAllUsers(req, res) { res.json(await User.find().select("-password")); }
async function getUserProfile(req, res) {
  try {
    const user = await User.findById(req.params.id).select("-password").populate("repositories starRepos", "name description visibility owner");
    if (!user) return res.status(404).json({ error: "User not found" });
    return res.json(user);
  } catch { return res.status(400).json({ error: "Invalid user ID" }); }
}
async function updateUserProfile(req, res) {
  if (req.params.id !== req.user.id) return res.status(403).json({ error: "You can only update your own profile" });
  const update = {};
  if (req.body.email) update.email = req.body.email.toLowerCase().trim();
  if (req.body.username) update.username = req.body.username.trim();
  if (req.body.password) update.password = await bcrypt.hash(req.body.password, 12);
  try { return res.json(await User.findByIdAndUpdate(req.user.id, update, { new: true, runValidators: true }).select("-password")); }
  catch (err) { return res.status(err.code === 11000 ? 409 : 400).json({ error: "Unable to update profile" }); }
}
async function deleteUserProfile(req, res) {
  if (req.params.id !== req.user.id) return res.status(403).json({ error: "You can only delete your own profile" });
  await Repository.deleteMany({ owner: req.user.id });
  await User.findByIdAndDelete(req.user.id);
  return res.json({ message: "User profile deleted" });
}
async function toggleFollow(req, res) {
  if (req.params.id === req.user.id) return res.status(400).json({ error: "You cannot follow yourself" });
  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ error: "User not found" });
  const user = await User.findById(req.user.id);
  const exists = user.followedUsers.some((id) => id.equals(target._id));
  await User.findByIdAndUpdate(req.user.id, exists ? { $pull: { followedUsers: target._id } } : { $addToSet: { followedUsers: target._id } });
  if (!exists) await Activity.create({ user: req.user.id, type: "follow", message: `Followed ${target.username}` });
  return res.json({ following: !exists });
}
async function getActivity(req, res) {
  if (req.params.id !== req.user.id) return res.status(403).json({ error: "You can only view your own activity" });
  return res.json(await Activity.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(365));
}
module.exports = { getAllUsers, signup, login, getUserProfile, updateUserProfile, deleteUserProfile, toggleFollow, getActivity };
