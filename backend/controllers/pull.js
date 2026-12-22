const fs = require("fs").promises;
const path = require("path");

async function pullRepo() {
  const { s3, S3_BUCKET } = require("../config/aws-config");
  const repoPath = path.resolve(process.cwd(), ".apnaGit");
  const commitsPath = path.join(repoPath, "commits");
  const config = JSON.parse(await fs.readFile(path.join(repoPath, "config.json"), "utf8"));
  if (!S3_BUCKET) throw new Error("Set R2_BUCKET or S3_BUCKET before pulling");

  try {
    const data = await s3
      .listObjectsV2({
        Bucket: S3_BUCKET,
        Prefix: `${config.repository || "default"}/commits/`,
      })
      .promise();

    const objects = data.Contents;

    for (const object of objects) {
      const key = object.Key;
      const relativeKey = key.split("/").slice(1).join("/");
      const destination = path.join(repoPath, relativeKey);
      const commitDir = path.dirname(destination);

      await fs.mkdir(commitDir, { recursive: true });

      const params = {
        Bucket: S3_BUCKET,
        Key: key,
      };

      const fileContent = await s3.getObject(params).promise();
      await fs.writeFile(destination, fileContent.Body);

      console.log("All commits pulled from S3.");
    }
  } catch (err) {
    console.error("Unable to pull : ", err);
  }
}

module.exports = { pullRepo };
