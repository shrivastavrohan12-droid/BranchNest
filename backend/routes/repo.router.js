const express = require("express");
const repoController = require("../controllers/repoController");
const auth = require("../middleware/authMiddleware");
const { requireRepositoryOwner } = require("../middleware/authorizeMiddleware");

const repoRouter = express.Router();

repoRouter.post("/repo/create", auth, repoController.createRepository);
repoRouter.get("/repo/all", repoController.getAllRepositories);
repoRouter.get("/repo/name/:name", auth.optionalAuth, repoController.fetchRepositoryByName);
repoRouter.get("/repo/user/:userID", auth, repoController.fetchRepositoriesForCurrentUser);
repoRouter.post("/repo/:id/star", auth, repoController.toggleStar);
repoRouter.get("/repo/:id", auth, repoController.fetchRepositoryById);
repoRouter.put("/repo/update/:id", auth, requireRepositoryOwner, repoController.updateRepositoryById);
repoRouter.delete("/repo/delete/:id", auth, requireRepositoryOwner, repoController.deleteRepositoryById);
repoRouter.patch("/repo/toggle/:id", auth, requireRepositoryOwner, repoController.toggleVisibilityById);

module.exports = repoRouter;
