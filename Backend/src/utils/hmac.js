const crypto = require("crypto");

function generateNonce() {
  return crypto.randomBytes(16).toString("hex");
}

function signPayload({ secret, timestamp, nonce, rawBody }) {
  const canonical = `${timestamp}.${nonce}.${rawBody}`;
  return crypto.createHmac("sha256", secret).update(canonical, "utf8").digest("hex");
}

function verifySignature({ secret, timestamp, nonce, rawBody, signature }) {
  if (typeof signature !== "string" || !/^[a-f0-9]{64}$/i.test(signature)) {
    return false;
  }

  const expected = signPayload({ secret, timestamp, nonce, rawBody });
  const providedBuf = Buffer.from(signature.toLowerCase(), "hex");
  const expectedBuf = Buffer.from(expected, "hex");

  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

module.exports = {
  generateNonce,
  signPayload,
  verifySignature
};
