const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

process.env.JWT_SECRET_KEY = "unit-test-secret-key-for-api";

const { createApp, getAllowedOrigins } = require("../index");
const { signToken } = require("../utils/token");
const User = require("../models/userModel");
const Repository = require("../models/repoModel");
const Issue = require("../models/issueModel");

async function withServer(run) {
  const app = createApp();
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, "127.0.0.1", () => resolve(instance));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await run(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("getAllowedOrigins trims whitespace and trailing slashes", () => {
  process.env.FRONTEND_URL = " http://localhost:5173/ , https://app.example.com/ ";
  assert.deepEqual(getAllowedOrigins(), ["http://localhost:5173", "https://app.example.com"]);
  delete process.env.FRONTEND_URL;
});

test("health and database guard behave cleanly when DB is disconnected", async () => {
  await withServer(async (baseUrl) => {
    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 503);
    const healthBody = await healthRes.json();
    assert.equal(healthBody.database, "disconnected");

    const rootRes = await fetch(`${baseUrl}/`);
    assert.equal(rootRes.status, 200);
    assert.equal(await rootRes.text(), "Welcome!");

    const apiRes = await fetch(`${baseUrl}/repo/all`);
    assert.equal(apiRes.status, 503);
  });
});

test("auth, private repo protection, and JSON error handling when DB readyState is mocked", async () => {
  const descriptor = Object.getOwnPropertyDescriptor(mongoose.connection, "readyState");
  Object.defineProperty(mongoose.connection, "readyState", { configurable: true, value: 1 });

  const origRepoFindById = Repository.findById;
  const origRepoFindOne = Repository.findOne;
  const origUserFindById = User.findById;
  const origUserCount = User.countDocuments;
  const origIssueFindById = Issue.findById;

  const ownerId = new mongoose.Types.ObjectId().toString();
  const strangerId = new mongoose.Types.ObjectId().toString();
  const privateRepoId = new mongoose.Types.ObjectId().toString();

  Repository.findById = () => ({
    populate() {
      return this;
    },
    async exec() {
      return this;
    },
    then(resolve) {
      resolve({
        _id: privateRepoId,
        name: "secret-repo",
        visibility: false,
        owner: { _id: ownerId, username: "alice" },
        issues: [],
        toObject() {
          return {
            _id: privateRepoId,
            name: "secret-repo",
            visibility: false,
            owner: { _id: ownerId, username: "alice" },
            issues: [],
          };
        },
      });
    },
  });

  Repository.findOne = () => ({
    populate() {
      return this;
    },
    then(resolve) {
      resolve({
        _id: privateRepoId,
        name: "secret-repo",
        visibility: false,
        owner: { _id: ownerId, username: "alice" },
        issues: [],
      });
    },
  });

  User.countDocuments = async () => 2;
  User.findById = () => ({
    select: async () => ({ starRepos: [] }),
  });
  Issue.findById = () => ({
    populate: async () => null,
  });

  try {
    await withServer(async (baseUrl) => {
      // Unauthenticated protected route -> 401
      const noAuth = await fetch(`${baseUrl}/repo/${privateRepoId}`);
      assert.equal(noAuth.status, 401);

      // Malformed JSON -> 400
      const badJson = await fetch(`${baseUrl}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{bad",
      });
      assert.equal(badJson.status, 400);

      // Unknown route -> 404
      const notFound = await fetch(`${baseUrl}/does-not-exist`);
      assert.equal(notFound.status, 404);

      // Private repo accessed by stranger -> 403
      const strangerToken = signToken({ id: strangerId }, 60);
      const forbiddenById = await fetch(`${baseUrl}/repo/${privateRepoId}`, {
        headers: { Authorization: `Bearer ${strangerToken}` },
      });
      assert.equal(forbiddenById.status, 403);

      // Private repo accessed by name without auth -> 403
      const forbiddenByName = await fetch(`${baseUrl}/repo/name/secret-repo`);
      assert.equal(forbiddenByName.status, 403);

      // Private repo accessed by owner -> 200 with star metadata
      const ownerToken = signToken({ id: ownerId }, 60);
      const allowed = await fetch(`${baseUrl}/repo/${privateRepoId}`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      assert.equal(allowed.status, 200);
      const repoBody = await allowed.json();
      assert.equal(repoBody.name, "secret-repo");
      assert.equal(repoBody.starCount, 2);
      assert.equal(repoBody.isStarred, false);

      // Signup rejects short password / short username -> 400
      const weakSignup = await fetch(`${baseUrl}/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "a", email: "bad", password: "123" }),
      });
      assert.equal(weakSignup.status, 400);

      // Profile update forbids updating another user -> 403
      const updateOther = await fetch(`${baseUrl}/updateProfile/${strangerId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({ username: "hacker" }),
      });
      assert.equal(updateOther.status, 403);
    });
  } finally {
    Repository.findById = origRepoFindById;
    Repository.findOne = origRepoFindOne;
    User.findById = origUserFindById;
    User.countDocuments = origUserCount;
    Issue.findById = origIssueFindById;
    if (descriptor) {
      Object.defineProperty(mongoose.connection, "readyState", descriptor);
    }
  }
});
