const fs = require("fs").promises;
const path = require("path");

async function pushRepo(cwd = process.cwd()) {
  const { s3, S3_BUCKET } = require("../config/aws-config");
  const repoPath = path.resolve(cwd, ".branchnest");
  const commitsPath = path.join(repoPath, "commits");

  try {
    const config = JSON.parse(await fs.readFile(path.join(repoPath, "config.json"), "utf8"));
    const bucket = S3_BUCKET || config.bucket;
    if (!bucket) {
      throw new Error("Set R2_BUCKET or S3_BUCKET before pushing");
    }

    const commitDirs = await fs.readdir(commitsPath);
    for (const commitDir of commitDirs) {
      const commitPath = path.join(commitsPath, commitDir);
      const files = await fs.readdir(commitPath);

      for (const file of files) {
        const filePath = path.join(commitPath, file);
        const fileContent = await fs.readFile(filePath);
        await s3
          .upload({
            Bucket: bucket,
            Key: `${config.repository || "default"}/commits/${commitDir}/${file}`,
            Body: fileContent,
          })
          .promise();
      }
    }

    console.log("All commits pushed to remote storage.");
  } catch (err) {
    process.exitCode = 1;
    console.error("Error pushing commits:", err.message);
  }
}

module.exports = { pushRepo };
