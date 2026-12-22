const AWS = require("aws-sdk");

AWS.config.update({
  region: process.env.S3_REGION || "auto",
  accessKeyId: process.env.R2_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY,
});

const s3 = new AWS.S3({ endpoint: process.env.R2_ENDPOINT || undefined, s3ForcePathStyle: Boolean(process.env.R2_ENDPOINT) });
const S3_BUCKET = process.env.R2_BUCKET || process.env.S3_BUCKET;

module.exports = { s3, S3_BUCKET };
