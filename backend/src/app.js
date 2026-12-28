import cors from "cors";
import express from "express";
import errorHandler from "./middleware/errorHandler.js";
import notFound from "./middleware/notFound.js";
import healthRoutes from "./routes/healthRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import skillRoutes from "./routes/skillRoutes.js";
import educationRoutes from "./routes/educationRoutes.js";
import certificationRoutes from "./routes/certificationRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import adminRoutes, { requireAdmin } from "./routes/adminRoutes.js";
import { createMessageRouter } from "./routes/messageRoutes.js";

const allowedOrigins = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);

const app = express();

app.disable("x-powered-by");
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("CORS origin not allowed."));
    },
  }),
);
app.use(express.json({ limit: "100kb" }));
app.use("/api", healthRoutes);
app.use("/api", projectRoutes);
app.use("/api", skillRoutes);
app.use("/api", educationRoutes);
app.use("/api", certificationRoutes);
app.use("/api", contactRoutes);
app.use("/api", adminRoutes);
app.use("/api", createMessageRouter({ authenticate: requireAdmin }));
app.use(notFound);
app.use(errorHandler);

export default app;
