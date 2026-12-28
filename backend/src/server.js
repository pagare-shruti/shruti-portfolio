import dotenv from "dotenv";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import app from "./app.js";
import connectDB from "./config/db.js";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

const port = Number(process.env.PORT || 5000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

let server;
let startupPromise;
let shutdownPromise;
let disconnectDatabase = () => mongoose.disconnect();

export function startServer({
  connect = connectDB,
  disconnect = () => mongoose.disconnect(),
  serverPort = port,
} = {}) {
  if (shutdownPromise) {
    return Promise.reject(new Error("Backend shutdown has already started."));
  }
  if (startupPromise) {
    return startupPromise;
  }
  if (!Number.isInteger(serverPort) || serverPort < 0 || serverPort > 65535) {
    return Promise.reject(new Error("Invalid server port."));
  }

  disconnectDatabase = disconnect;
  startupPromise = (async () => {
    await connect();
    if (shutdownPromise) {
      return null;
    }

    return new Promise((resolveServer, rejectServer) => {
      const listeningServer = app.listen(serverPort);
      listeningServer.once("error", rejectServer);
      listeningServer.once("listening", () => {
        server = listeningServer;
        console.info(`Backend listening on port ${server.address().port}.`);
        resolveServer(server);
      });
    });
  })();

  return startupPromise;
}

export function shutdownServer() {
  if (shutdownPromise) {
    return shutdownPromise;
  }

  shutdownPromise = (async () => {
    if (startupPromise) {
      try {
        await startupPromise;
      } catch {
        // Startup errors are reported by the startup handler.
      }
    }

    let shutdownFailed = false;
    if (server?.listening) {
      try {
        await new Promise((resolveClose, rejectClose) => {
          server.close((error) => {
            if (error) {
              rejectClose(error);
              return;
            }
            resolveClose();
          });
        });
      } catch {
        console.error("Failed to close the HTTP server cleanly.");
        shutdownFailed = true;
      }
    }

    try {
      await disconnectDatabase();
    } catch {
      console.error("Failed to close the MongoDB connection cleanly.");
      shutdownFailed = true;
    }

    if (shutdownFailed) {
      throw new Error("Backend shutdown did not complete cleanly.");
    }
    console.info("Backend shutdown complete.");
  })();

  return shutdownPromise;
}

export function registerShutdownHandlers() {
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, () => {
      shutdownServer().catch(() => {
        console.error("Graceful shutdown failed.");
        process.exitCode = 1;
      });
    });
  }
}

async function startBackend() {
  try {
    await startServer();
  } catch (error) {
    const safeMessages = new Set([
      "MONGODB_URI is not configured.",
      "MongoDB connection failed. Check MONGODB_URI and ensure the server is reachable.",
    ]);
    console.error(
      safeMessages.has(error.message)
        ? error.message
        : "Backend startup failed. Check MongoDB availability and server configuration.",
    );
    try {
      await shutdownServer();
    } catch {
      console.error("Backend startup cleanup failed.");
    }
    process.exitCode = 1;
  }
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
) {
  registerShutdownHandlers();
  startBackend();
}
