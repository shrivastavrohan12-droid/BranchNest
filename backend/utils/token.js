const crypto = require("crypto");

const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");

function signToken(payload, expiresInSeconds = 7 * 24 * 60 * 60) {
  const header = encode({ alg: "HS256", typ: "JWT" });
  const body = encode({ ...payload, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + expiresInSeconds });
  const signature = crypto.createHmac("sha256", process.env.JWT_SECRET_KEY).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${signature}`;
}

function verifyToken(token) {
  const [header, body, signature] = token.split(".");
  if (!header || !body || !signature) throw new Error("Malformed token");
  const expected = crypto.createHmac("sha256", process.env.JWT_SECRET_KEY).update(`${header}.${body}`).digest("base64url");
  if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) throw new Error("Invalid signature");
  const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  if (!payload.exp || payload.exp <= Math.floor(Date.now() / 1000)) throw new Error("Expired token");
  return payload;
}

module.exports = { signToken, verifyToken };
