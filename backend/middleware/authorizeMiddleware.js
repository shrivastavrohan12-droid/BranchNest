const mongoose = require("mongoose");
const Repository = require("../models/repoModel");

async function requireRepositoryOwner(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid repository ID" });
  }

  try {
    const repository = await Repository.findById(req.params.id);
    if (!repository) {
      return res.status(404).json({ error: "Repository not found" });
    }
    if (repository.owner.toString() !== req.user.id) {
      return res.status(403).json({ error: "You do not own this repository" });
    }
    req.repository = repository;
    return next();
  } catch {
    return res.status(400).json({ error: "Invalid repository ID" });
  }
}

module.exports = { requireRepositoryOwner };
