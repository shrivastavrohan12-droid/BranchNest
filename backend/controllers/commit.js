const fs = require("fs").promises;
const path = require("path");
const { v4: uuidv4 } = require("uuid");

async function commitRepo(message, cwd = process.cwd()) {
  const repoPath = path.resolve(cwd, ".branchnest");
  const stagedPath = path.join(repoPath, "staging");
  const commitsPath = path.join(repoPath, "commits");

  try {
    const files = await fs.readdir(stagedPath);
    if (files.length === 0) {
      console.log("No staged files to commit. Use `add <file>` first.");
      return null;
    }

    const commitID = uuidv4();
    const commitDir = path.join(commitsPath, commitID);
    await fs.mkdir(commitDir, { recursive: true });

    for (const file of files) {
      await fs.copyFile(path.join(stagedPath, file), path.join(commitDir, file));
      await fs.rm(path.join(stagedPath, file), { force: true });
    }

    await fs.writeFile(
      path.join(commitDir, "commit.json"),
      JSON.stringify({ message, date: new Date().toISOString() }, null, 2)
    );

    console.log(`Commit ${commitID} created with message: ${message}`);
    return commitID;
  } catch (err) {
    process.exitCode = 1;
    console.error("Error committing files:", err.message);
    return null;
  }
}

module.exports = { commitRepo };
