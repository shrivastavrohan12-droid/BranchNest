const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/userModel");
const Repository = require("../models/repoModel");
const Issue = require("../models/issueModel");
const Activity = require("../models/activityModel");
const asyncHandler = require("../utils/asyncHandler");
const { signToken } = require("../utils/token");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicUser(user) {
  return {
    id: user._id,
    _id: user._id,
    username: user.username,
    email: user.email,
    repositories: user.repositories,
    followedUsers: user.followedUsers,
    starRepos: user.starRepos,
    createdAt: user.createdAt,
  };
}

function tokenFor(user) {
  return signToken({ id: user._id.toString() });
}

const signup = asyncHandler(async (req, res) => {
  const username = typeof req.body.username === "string" ? req.body.username.trim() : "";
  const email = typeof req.body.email === "string" ? req.body.email.toLowerCase().trim() : "";
  const password = typeof req.body.password === "string" ? req.body.password : "";

  if (username.length < 2 || !EMAIL_PATTERN.test(email) || password.length < 6) {
    return res.status(400).json({
      error: "Username (min 2 chars), valid email, and password of at least 6 characters are required",
    });
  }

  try {
    const existing = await User.findOne({ $or: [{ username }, { email }] });
    if (existing) {
      return res.status(409).json({ error: "Username or email is already in use" });
    }

    const user = await User.create({
      username,
      email,
      password: await bcrypt.hash(password, 12),
    });

    return res.status(201).json({
      token: tokenFor(user),
      userId: user._id,
      user: publicUser(user),
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: "Username or email is already in use" });
    }
    throw err;
  }
});

const login = asyncHandler(async (req, res) => {
  const email = typeof req.body.email === "string" ? req.body.email.toLowerCase().trim() : "";
  const password = typeof req.body.password === "string" ? req.body.password : "";

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const user = await User.findOne({ email });
  if (!user || !user.password || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  return res.json({
    token: tokenFor(user),
    userId: user._id,
    user: publicUser(user),
  });
});

const getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find().select("_id username createdAt").sort({ username: 1 });
  return res.json(users);
});

const getUserProfile = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid user ID" });
  }

  const user = await User.findById(req.params.id)
    .select("-password")
    .populate("repositories starRepos", "name description visibility owner");

  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  const isSelf = req.params.id === req.user.id;
  const profile = user.toObject();
  const canViewRepo = (repo) =>
    Boolean(repo && (repo.visibility || (isSelf && repo.owner?.toString() === req.user.id)));

  profile.repositories = (profile.repositories || []).filter(canViewRepo);
  profile.starRepos = (profile.starRepos || []).filter(canViewRepo);
  if (!isSelf) {
    delete profile.email;
  }

  return res.json(profile);
});

const updateUserProfile = asyncHandler(async (req, res) => {
  if (req.params.id !== req.user.id) {
    return res.status(403).json({ error: "You can only update your own profile" });
  }

  const update = {};
  if (req.body.email !== undefined) {
    const email = typeof req.body.email === "string" ? req.body.email.toLowerCase().trim() : "";
    if (!EMAIL_PATTERN.test(email)) {
      return res.status(400).json({ error: "Please provide a valid email address" });
    }
    update.email = email;
  }
  if (req.body.username !== undefined) {
    const username = typeof req.body.username === "string" ? req.body.username.trim() : "";
    if (username.length < 2) {
      return res.status(400).json({ error: "Username must be at least 2 characters" });
    }
    update.username = username;
  }
  if (req.body.password !== undefined && req.body.password !== "") {
    if (typeof req.body.password !== "string" || req.body.password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }
    update.password = await bcrypt.hash(req.body.password, 12);
  }

  if (Object.keys(update).length === 0) {
    return res.status(400).json({ error: "No valid fields provided for update" });
  }

  try {
    const updated = await User.findByIdAndUpdate(req.user.id, update, {
      new: true,
      runValidators: true,
    })
      .select("-password")
      .populate("repositories starRepos", "name description visibility owner");

    if (!updated) {
      return res.status(404).json({ error: "User not found" });
    }
    return res.json(updated);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: "Username or email is already in use" });
    }
    return res.status(400).json({ error: "Unable to update profile" });
  }
});

const deleteUserProfile = asyncHandler(async (req, res) => {
  if (req.params.id !== req.user.id) {
    return res.status(403).json({ error: "You can only delete your own profile" });
  }

  const ownedRepos = await Repository.find({ owner: req.user.id }).select("_id");
  const repoIds = ownedRepos.map((repo) => repo._id);

  if (repoIds.length > 0) {
    await Issue.deleteMany({ repository: { $in: repoIds } });
    await User.updateMany({}, { $pull: { repositories: { $in: repoIds }, starRepos: { $in: repoIds } } });
    await Repository.deleteMany({ owner: req.user.id });
  }

  await User.updateMany({}, { $pull: { followedUsers: req.user.id } });
  await Activity.deleteMany({ user: req.user.id });
  await User.findByIdAndDelete(req.user.id);

  return res.json({ message: "User profile deleted" });
});

const toggleFollow = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid user ID" });
  }
  if (req.params.id === req.user.id) {
    return res.status(400).json({ error: "You cannot follow yourself" });
  }

  const [target, user] = await Promise.all([
    User.findById(req.params.id),
    User.findById(req.user.id),
  ]);

  if (!target) {
    return res.status(404).json({ error: "User not found" });
  }
  if (!user) {
    return res.status(404).json({ error: "Current user not found" });
  }

  const exists = user.followedUsers.some((id) => id.equals(target._id));
  await User.findByIdAndUpdate(
    req.user.id,
    exists ? { $pull: { followedUsers: target._id } } : { $addToSet: { followedUsers: target._id } }
  );

  if (!exists) {
    await Activity.create({
      user: req.user.id,
      type: "follow",
      message: `Followed ${target.username}`,
    });
  }

  return res.json({ following: !exists });
});

const getActivity = asyncHandler(async (req, res) => {
  if (req.params.id !== req.user.id) {
    return res.status(403).json({ error: "You can only view your own activity" });
  }

  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

  const activities = await Activity.find({
    user: req.user.id,
    createdAt: { $gte: oneYearAgo },
  }).sort({ createdAt: -1 });

  return res.json(activities);
});

module.exports = {
  getAllUsers,
  signup,
  login,
  getUserProfile,
  updateUserProfile,
  deleteUserProfile,
  toggleFollow,
  getActivity,
};
