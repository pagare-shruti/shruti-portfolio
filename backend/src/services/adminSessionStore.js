import { createHash, randomBytes } from "node:crypto";

const defaultSessionTtlMs = 60 * 60 * 1000;
const maxActiveSessions = 50000;

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export function createAdminSessionStore({
  ttlMs = defaultSessionTtlMs,
  now = Date.now,
} = {}) {
  const sessions = new Map();

  function issue(adminId) {
    const currentTime = now();
    for (const [key, session] of sessions) {
      if (session.expiresAt <= currentTime) {
        sessions.delete(key);
      }
    }
    if (sessions.size >= maxActiveSessions) {
      return null;
    }

    const token = randomBytes(32).toString("base64url");
    const key = hashToken(token);
    const expiresAt = currentTime + ttlMs;
    sessions.set(key, { adminId: String(adminId), expiresAt });
    return { token, expiresAt };
  }

  function find(token) {
    const key = hashToken(token);
    const session = sessions.get(key);
    if (!session) {
      return null;
    }

    if (session.expiresAt <= now()) {
      sessions.delete(key);
      return null;
    }

    return { ...session, key };
  }

  function revoke(key) {
    sessions.delete(key);
  }

  return { issue, find, revoke };
}
