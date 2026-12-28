const defaultWindowMs = 15 * 60 * 1000;
const maxTrackedAddresses = 10000;

export function createLoginRateLimiter({
  maxAttempts = 5,
  windowMs = defaultWindowMs,
  now = Date.now,
} = {}) {
  const attempts = new Map();

  return function loginRateLimiter(request, response, next) {
    const currentTime = now();
    for (const [address, entry] of attempts) {
      if (entry.resetAt <= currentTime) {
        attempts.delete(address);
      }
    }

    const address = request.ip || request.socket.remoteAddress || "unknown";
    let entry = attempts.get(address);
    if (!entry) {
      if (attempts.size >= maxTrackedAddresses) {
        const oldestAddress = attempts.keys().next().value;
        attempts.delete(oldestAddress);
      }
      entry = { count: 0, resetAt: currentTime + windowMs };
      attempts.set(address, entry);
    }

    if (entry.count >= maxAttempts) {
      response.set(
        "Retry-After",
        String(Math.max(1, Math.ceil((entry.resetAt - currentTime) / 1000))),
      );
      response
        .status(429)
        .json({ success: false, message: "Too many login attempts." });
      return;
    }

    entry.count += 1;
    next();
  };
}
