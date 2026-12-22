const express = require("express");
const userController = require("../controllers/userController");
const auth = require("../middleware/authMiddleware");

const userRouter = express.Router();

userRouter.get("/allUsers", auth, userController.getAllUsers);
userRouter.post("/signup", userController.signup);
userRouter.post("/login", userController.login);
userRouter.get("/userProfile/:id", auth, userController.getUserProfile);
userRouter.put("/updateProfile/:id", auth, userController.updateUserProfile);
userRouter.delete("/deleteProfile/:id", auth, userController.deleteUserProfile);
userRouter.post("/user/:id/follow", auth, userController.toggleFollow);
userRouter.get("/user/:id/activity", auth, userController.getActivity);

module.exports = userRouter;
