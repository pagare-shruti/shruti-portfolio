import { Router } from "express";
import { createContactController } from "../controllers/contactController.js";

export function createContactRouter(config = process.env) {
  const router = Router();
  router.get("/contact", createContactController(config));
  return router;
}

export default createContactRouter();
