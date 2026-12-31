const fs = require("fs").promises;
const path = require("path");

async function initRepo(cwd = process.cwd()) {
  const repoPath = path.resolve(cwd, ".branchnest");
  const commitsPath = path.join(repoPath, "commits");
  const stagingPath = path.join(repoPath, "staging");

  try {
    await fs.mkdir(commitsPath, { recursive: true });
    await fs.mkdir(stagingPath, { recursive: true });
    await fs.writeFile(
      path.join(repoPath, "config.json"),
      JSON.stringify(
        {
          bucket: process.env.R2_BUCKET || process.env.S3_BUCKET || "",
          repository: process.env.S3_REPOSITORY || path.basename(cwd),
        },
        null,
        2
      )
    );
    console.log("Repository initialised!");
  } catch (err) {
    process.exitCode = 1;
    console.error("Error initialising repository:", err.message);
  }
}

module.exports = { initRepo };
