const test = require("node:test");
const assert = require("node:assert/strict");

process.env.JWT_SECRET_KEY = "unit-test-secret-key-for-signing";

const { signToken, verifyToken } = require("../utils/token");

test("signToken and verifyToken round-trip payload", () => {
  const token = signToken({ id: "user-123" }, 60);
  const payload = verifyToken(token);
  assert.equal(payload.id, "user-123");
  assert.ok(payload.exp > payload.iat);
});

test("verifyToken rejects tampered signature", () => {
  const token = signToken({ id: "user-123" }, 60);
  const parts = token.split(".");
  const tampered = `${parts[0]}.${parts[1]}.${parts[2].slice(0, -1)}A`;
  assert.throws(() => verifyToken(tampered), /Invalid signature/);
});

test("verifyToken rejects expired token", () => {
  const token = signToken({ id: "user-123" }, -5);
  assert.throws(() => verifyToken(token), /Expired token/);
});

test("verifyToken rejects malformed or non-string tokens", () => {
  assert.throws(() => verifyToken(null), /Malformed token/);
  assert.throws(() => verifyToken("abc.def"), /Malformed token/);
});
