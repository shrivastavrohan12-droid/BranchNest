const fs = require("fs").promises;
const path = require("path");

async function revertRepo(commitID, cwd = process.cwd()) {
  const repoPath = path.resolve(cwd, ".branchnest");
  const commitsPath = path.join(repoPath, "commits");

  try {
    if (!commitID || commitID.includes("/") || commitID.includes("\\") || commitID.includes("..")) {
      throw new Error("Invalid commit ID");
    }

    const commitDir = path.resolve(commitsPath, commitID);
    if (!commitDir.startsWith(`${commitsPath}${path.sep}`)) {
      throw new Error("Invalid commit ID");
    }

    const files = await fs.readdir(commitDir);
    const parentDir = path.resolve(repoPath, "..");

    for (const file of files) {
      if (file === "commit.json") continue;
      await fs.copyFile(path.join(commitDir, file), path.join(parentDir, file));
    }

    console.log(`Commit ${commitID} reverted successfully!`);
  } catch (err) {
    process.exitCode = 1;
    console.error("Unable to revert:", err.message);
  }
}

module.exports = { revertRepo };
