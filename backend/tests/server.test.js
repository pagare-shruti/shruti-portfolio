import assert from "node:assert/strict";
import { createServer as createNetServer } from "node:net";
import { test } from "node:test";
import mongoose from "mongoose";
import {
  registerShutdownHandlers,
  shutdownServer,
  startServer,
} from "../src/server.js";

async function getAvailablePort() {
  const probe = createNetServer();
  await new Promise((resolve, reject) => {
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", resolve);
  });
  const { port } = probe.address();
  await new Promise((resolve, reject) => {
    probe.close((error) => (error ? reject(error) : resolve()));
  });
  return port;
}

test("starts after database connection, reports health, and shuts down cleanly", async () => {
  const port = await getAvailablePort();
  let releaseConnection;
  let connectionAttempts = 0;
  let disconnected = false;
  const pendingConnection = new Promise((resolve) => {
    releaseConnection = resolve;
  });

  const startup = startServer({
    async connect() {
      connectionAttempts += 1;
      await pendingConnection;
      mongoose.connection.readyState = 1;
    },
    async disconnect() {
      disconnected = true;
      mongoose.connection.readyState = 0;
    },
    serverPort: port,
  });

  assert.equal(startServer(), startup);
  assert.equal(connectionAttempts, 1);

  const preConnectionProbe = createNetServer();
  await new Promise((resolve, reject) => {
    preConnectionProbe.once("error", reject);
    preConnectionProbe.listen(port, "127.0.0.1", resolve);
  });
  await new Promise((resolve, reject) => {
    preConnectionProbe.close((error) => (error ? reject(error) : resolve()));
  });

  releaseConnection();

  const server = await startup;
  assert.equal(server.listening, true);

  const healthyResponse = await fetch(`http://127.0.0.1:${port}/api/health`);
  assert.equal(healthyResponse.status, 200);
  assert.deepEqual(await healthyResponse.json(), {
    status: "ok",
    server: "running",
    database: "connected",
  });

  mongoose.connection.readyState = 0;
  const unhealthyResponse = await fetch(`http://127.0.0.1:${port}/api/health`);
  assert.equal(unhealthyResponse.status, 503);
  assert.deepEqual(await unhealthyResponse.json(), {
    status: "unavailable",
    server: "running",
    database: "disconnected",
  });

  registerShutdownHandlers();
  process.emit("SIGINT");
  process.emit("SIGTERM");
  await shutdownServer();
  assert.equal(server.listening, false);
  assert.equal(disconnected, true);
});
