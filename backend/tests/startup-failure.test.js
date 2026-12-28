import assert from "node:assert/strict";
import { createServer as createNetServer } from "node:net";
import { test } from "node:test";
import { shutdownServer, startServer } from "../src/server.js";

test("does not listen when the database connection fails", async () => {
  const probe = createNetServer();
  await new Promise((resolve, reject) => {
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", resolve);
  });
  const { port } = probe.address();
  await new Promise((resolve, reject) => {
    probe.close((error) => (error ? reject(error) : resolve()));
  });

  await assert.rejects(
    startServer({
      async connect() {
        throw new Error("database connection unavailable");
      },
      serverPort: port,
    }),
    /database connection unavailable/,
  );

  const listenerProbe = createNetServer();
  await new Promise((resolve, reject) => {
    listenerProbe.once("error", reject);
    listenerProbe.listen(port, "127.0.0.1", resolve);
  });
  await new Promise((resolve, reject) => {
    listenerProbe.close((error) => (error ? reject(error) : resolve()));
  });

  await shutdownServer();
});
