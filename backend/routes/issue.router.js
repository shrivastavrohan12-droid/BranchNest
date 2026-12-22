const express = require("express");
const issueController = require("../controllers/issueController");
const auth = require("../middleware/authMiddleware");

const issueRouter = express.Router();

issueRouter.post("/issue/create", auth, issueController.createIssue);
issueRouter.put("/issue/update/:id", auth, issueController.updateIssueById);
issueRouter.delete("/issue/delete/:id", auth, issueController.deleteIssueById);
issueRouter.get("/issue/all", auth, issueController.getAllIssues);
issueRouter.get("/issue/:id", auth, issueController.getIssueById);

module.exports = issueRouter;
