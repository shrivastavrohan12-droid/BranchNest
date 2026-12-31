const express = require("express");
const dotenv = require("dotenv");
const path = require("path");
const cors = require("cors");
const mongoose = require("mongoose");
const yargs = require("yargs");
const { hideBin } = require("yargs/helpers");

const mainRouter = require("./routes/main.router");
const { initRepo } = require("./controllers/init");
const { addRepo } = require("./controllers/add");
const { commitRepo } = require("./controllers/commit");
const { pushRepo } = require("./controllers/push");
const { pullRepo } = require("./controllers/pull");
const { revertRepo } = require("./controllers/revert");

function loadEnv() {
  dotenv.config({ path: process.env.DOTENV_CONFIG_PATH || path.resolve(__dirname, "../.env") });
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET_KEY) {
    dotenv.config({ path: path.resolve(__dirname, ".env") });
  }
}

function getAllowedOrigins() {
  return (process.env.FRONTEND_URL || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

function createApp() {
  const app = express();
  const allowedOrigins = getAllowedOrigins();

  app.use(cors({ origin: allowedOrigins, credentials: true }));
  app.use(express.json());

  app.get("/health", (req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? 200 : 503).json({
      status: connected ? "ok" : "degraded",
      database: connected ? "connected" : "disconnected",
    });
  });

  app.use((req, res, next) => {
    if (req.path === "/") {
      return next();
    }
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        error: "Database is unavailable. Check MONGODB_URI and Atlas Network Access, then restart the backend.",
      });
    }
    return next();
  });

  app.use("/", mainRouter);

  app.use((req, res) => {
    res.status(404).json({ error: "Route not found" });
  });

  app.use((err, req, res, next) => {
    if (res.headersSent) {
      return next(err);
    }
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON payload" });
    }
    if (err.name === "CastError") {
      return res.status(400).json({ error: "Invalid identifier format" });
    }
    if (err.name === "ValidationError") {
      return res.status(400).json({ error: err.message });
    }
    if (err.code === 11000) {
      return res.status(409).json({ error: "Resource already exists" });
    }
    console.error("Unhandled server error:", err);
    return res.status(500).json({ error: "Internal server error" });
  });

  return app;
}

function startServer() {
  const port = process.env.PORT || 3000;
  const mongoURI = process.env.MONGODB_URI;

  if (!mongoURI || !process.env.JWT_SECRET_KEY) {
    console.error("MONGODB_URI and JWT_SECRET_KEY must be set in the environment.");
    process.exit(1);
  }

  mongoose
    .connect(mongoURI)
    .then(() => console.log("MongoDB connected!"))
    .catch((err) => console.error("Unable to connect to MongoDB:", err.message));

  const app = createApp();
  return app.listen(port, () => {
    console.log(`Server is running on PORT ${port}`);
  });
}

function runCli() {
  loadEnv();

  yargs(hideBin(process.argv))
    .command("start", "Starts the API server", {}, startServer)
    .command("init", "Initialise a new repository", {}, () => initRepo())
    .command(
      "add <file>",
      "Add a file to the staging area",
      (cmd) => {
        cmd.positional("file", {
          describe: "File to add to the staging area",
          type: "string",
        });
      },
      (argv) => addRepo(argv.file)
    )
    .command(
      "commit <message>",
      "Commit the staged files",
      (cmd) => {
        cmd.positional("message", {
          describe: "Commit message",
          type: "string",
        });
      },
      (argv) => commitRepo(argv.message)
    )
    .command("push", "Push commits to remote storage", {}, () => pushRepo())
    .command("pull", "Pull commits from remote storage", {}, () => pullRepo())
    .command(
      "revert <commitID>",
      "Revert to a specific commit",
      (cmd) => {
        cmd.positional("commitID", {
          describe: "Commit ID to revert to",
          type: "string",
        });
      },
      (argv) => revertRepo(argv.commitID)
    )
    .demandCommand(1, "You need at least one command")
    .help()
    .strict()
    .parse();
}

if (require.main === module) {
  runCli();
}

module.exports = { createApp, startServer, loadEnv, getAllowedOrigins };
