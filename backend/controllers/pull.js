const fs = require("fs").promises;
const path = require("path");

async function pullRepo(cwd = process.cwd()) {
  const { s3, S3_BUCKET } = require("../config/aws-config");
  const repoPath = path.resolve(cwd, ".branchnest");

  try {
    const config = JSON.parse(await fs.readFile(path.join(repoPath, "config.json"), "utf8"));
    const bucket = S3_BUCKET || config.bucket;
    if (!bucket) {
      throw new Error("Set R2_BUCKET or S3_BUCKET before pulling");
    }

    const data = await s3
      .listObjectsV2({
        Bucket: bucket,
        Prefix: `${config.repository || "default"}/commits/`,
      })
      .promise();

    const objects = data.Contents || [];
    let pulledCount = 0;

    for (const object of objects) {
      const key = object.Key;
      if (!key || key.endsWith("/")) continue;

      const relativeKey = key.split("/").slice(1).join("/");
      if (!relativeKey) continue;

      const destination = path.resolve(repoPath, relativeKey);
      if (!destination.startsWith(`${repoPath}${path.sep}`)) {
        throw new Error(`Unsafe remote key path: ${key}`);
      }

      await fs.mkdir(path.dirname(destination), { recursive: true });
      const fileContent = await s3.getObject({ Bucket: bucket, Key: key }).promise();
      await fs.writeFile(destination, fileContent.Body);
      pulledCount += 1;
    }

    console.log(`Pulled ${pulledCount} file(s) from remote storage.`);
  } catch (err) {
    process.exitCode = 1;
    console.error("Unable to pull commits:", err.message);
  }
}

module.exports = { pullRepo };
