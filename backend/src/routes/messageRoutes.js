import { Router } from "express";
import { createMessageController } from "../controllers/messageController.js";
import Message from "../models/Message.js";
import { requireAdmin } from "./adminRoutes.js";

export function createMessageRouter({
  MessageModel = Message,
  authenticate = requireAdmin,
} = {}) {
  const router = Router();
  const {
    createMessage,
    getMessages,
    getMessageById,
    updateMessageReadStatus,
    deleteMessage,
  } = createMessageController(MessageModel);

  router.post("/messages", createMessage);
  router.get("/messages", authenticate, getMessages);
  router.get("/messages/:id", authenticate, getMessageById);
  router.patch("/messages/:id/read", authenticate, updateMessageReadStatus);
  router.delete("/messages/:id", authenticate, deleteMessage);

  return router;
}

export default createMessageRouter();
