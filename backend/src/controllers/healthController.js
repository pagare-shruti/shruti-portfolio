import mongoose from "mongoose";

function getHealth(_request, response) {
  const databaseConnected = mongoose.connection.readyState === 1;

  response.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? "ok" : "unavailable",
    server: "running",
    database: databaseConnected ? "connected" : "disconnected",
  });
}

export default getHealth;
