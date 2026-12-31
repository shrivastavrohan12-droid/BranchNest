const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs").promises;
const os = require("node:os");
const path = require("node:path");

const { initRepo } = require("../controllers/init");
const { addRepo } = require("../controllers/add");
const { commitRepo } = require("../controllers/commit");
const { revertRepo } = require("../controllers/revert");

test("CLI init, add, commit, and revert workflow preserves user files cleanly", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "branchnest-test-"));

  try {
    process.env.R2_BUCKET = "test-bucket";
    await initRepo(tempDir);

    const configRaw = await fs.readFile(path.join(tempDir, ".branchnest", "config.json"), "utf8");
    const config = JSON.parse(configRaw);
    assert.equal(config.bucket, "test-bucket");

    const filePath = path.join(tempDir, "hello.txt");
    await fs.writeFile(filePath, "version 1", "utf8");
    await addRepo("hello.txt", tempDir);

    const commitId = await commitRepo("Initial test commit", tempDir);
    assert.ok(commitId);

    const remainingStaged = await fs.readdir(path.join(tempDir, ".branchnest", "staging"));
    assert.equal(remainingStaged.length, 0);

    const emptyCommit = await commitRepo("Should skip empty staging", tempDir);
    assert.equal(emptyCommit, null);

    await fs.writeFile(filePath, "modified content", "utf8");
    await revertRepo(commitId, tempDir);

    const restored = await fs.readFile(filePath, "utf8");
    assert.equal(restored, "version 1");

    const rootEntries = await fs.readdir(tempDir);
    assert.equal(rootEntries.includes("commit.json"), false);
  } finally {
    delete process.env.R2_BUCKET;
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});

test("revertRepo blocks path traversal commit IDs", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "branchnest-sec-"));
  const originalExitCode = process.exitCode;
  try {
    await initRepo(tempDir);
    await revertRepo("../outside", tempDir);
    assert.equal(process.exitCode, 1);
  } finally {
    process.exitCode = originalExitCode;
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});
