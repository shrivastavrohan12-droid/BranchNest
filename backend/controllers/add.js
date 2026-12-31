const fs = require("fs").promises;
const path = require("path");

async function addRepo(filePath, cwd = process.cwd()) {
  const repoPath = path.resolve(cwd, ".branchnest");
  const stagingPath = path.join(repoPath, "staging");

  try {
    const resolvedFile = path.resolve(cwd, filePath);
    const stat = await fs.stat(resolvedFile);
    if (!stat.isFile()) {
      throw new Error(`"${filePath}" is not a regular file`);
    }

    await fs.mkdir(stagingPath, { recursive: true });
    const fileName = path.basename(resolvedFile);
    await fs.copyFile(resolvedFile, path.join(stagingPath, fileName));
    console.log(`File ${fileName} added to the staging area!`);
  } catch (err) {
    process.exitCode = 1;
    console.error("Error adding file:", err.message);
  }
}

module.exports = { addRepo };
