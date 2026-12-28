import Message from "../models/Message.js";
import {
  hasOnlyQueryParameters,
  invalidQuery,
  isValidMongoId,
  notFound,
  parsePositiveInteger,
} from "../utils/publicApi.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const publicMessageFields =
  "_id senderName email subject message isRead submittedAt createdAt";
const maxPageSize = 100;

function isPlainObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function validateMessageBody(body) {
  const allowedFields = ["name", "email", "subject", "message"];
  if (
    !isPlainObject(body) ||
    Object.keys(body).length !== allowedFields.length ||
    Object.keys(body).some((key) => !allowedFields.includes(key))
  ) {
    return null;
  }

  if (
    typeof body.name !== "string" ||
    body.name.length > 100 ||
    !body.name.trim() ||
    body.name.trim().length > 100 ||
    typeof body.email !== "string" ||
    body.email.length > 254 ||
    body.email.trim().length > 254 ||
    !emailPattern.test(body.email.trim()) ||
    typeof body.subject !== "string" ||
    body.subject.length > 200 ||
    !body.subject.trim() ||
    body.subject.trim().length > 200 ||
    typeof body.message !== "string" ||
    body.message.length > 10000 ||
    !body.message.trim() ||
    body.message.trim().length > 10000
  ) {
    return null;
  }

  return {
    senderName: body.name.trim(),
    email: body.email.trim().toLowerCase(),
    subject: body.subject.trim(),
    message: body.message.trim(),
  };
}

function parseMessageListQuery(query) {
  if (!hasOnlyQueryParameters(query, ["page", "limit", "isRead"])) {
    return { error: "Unsupported message query parameter." };
  }

  const page = parsePositiveInteger(query.page, 1);
  if (page === null) {
    return { error: "Page must be a positive safe integer." };
  }

  const limit = parsePositiveInteger(query.limit, 20, maxPageSize);
  if (limit === null) {
    return { error: `Limit must be an integer between 1 and ${maxPageSize}.` };
  }
  if (!Number.isSafeInteger((page - 1) * limit)) {
    return { error: "Page and limit produce an invalid offset." };
  }

  const filter = {};
  if (query.isRead !== undefined) {
    if (query.isRead !== "true" && query.isRead !== "false") {
      return { error: "isRead must be true or false." };
    }
    filter.isRead = query.isRead === "true";
  }

  return { page, limit, filter };
}

export function createMessageController(MessageModel = Message) {
  async function createMessage(request, response) {
    const message = validateMessageBody(request.body);
    if (!hasOnlyQueryParameters(request.query, []) || !message) {
      invalidQuery(
        response,
        "Name, email, subject, or message is invalid.",
      );
      return;
    }

    await MessageModel.create(message);
    response.status(201).json({
      success: true,
      data: { received: true },
    });
  }

  async function getMessages(request, response) {
    const parsed = parseMessageListQuery(request.query);
    if (parsed.error) {
      invalidQuery(response, parsed.error);
      return;
    }

    const { page, limit, filter } = parsed;
    const [messages, total] = await Promise.all([
      MessageModel.find(filter)
        .select(publicMessageFields)
        .sort({ submittedAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      MessageModel.countDocuments(filter),
    ]);

    response.status(200).json({
      success: true,
      data: {
        messages,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  }

  async function getMessageById(request, response) {
    if (!hasOnlyQueryParameters(request.query, [])) {
      invalidQuery(response, "Message details do not support query parameters.");
      return;
    }
    if (!isValidMongoId(request.params.id)) {
      invalidQuery(response, "Message ID is invalid.");
      return;
    }

    const message = await MessageModel.findById(request.params.id)
      .select(publicMessageFields)
      .lean();
    if (!message) {
      notFound(response, "Message not found.");
      return;
    }

    response.status(200).json({ success: true, data: { message } });
  }

  async function updateMessageReadStatus(request, response) {
    if (!hasOnlyQueryParameters(request.query, [])) {
      invalidQuery(response, "Message updates do not support query parameters.");
      return;
    }
    if (!isValidMongoId(request.params.id)) {
      invalidQuery(response, "Message ID is invalid.");
      return;
    }
    if (
      !isPlainObject(request.body) ||
      Object.keys(request.body).length !== 1 ||
      typeof request.body.isRead !== "boolean"
    ) {
      invalidQuery(response, "Request body must contain only a boolean isRead.");
      return;
    }

    const message = await MessageModel.findByIdAndUpdate(
      request.params.id,
      { isRead: request.body.isRead },
      { new: true, runValidators: true },
    )
      .select(publicMessageFields)
      .lean();
    if (!message) {
      notFound(response, "Message not found.");
      return;
    }

    response.status(200).json({
      success: true,
      data: { message },
    });
  }

  async function deleteMessage(request, response) {
    if (!hasOnlyQueryParameters(request.query, [])) {
      invalidQuery(response, "Message deletion does not support query parameters.");
      return;
    }
    if (!isValidMongoId(request.params.id)) {
      invalidQuery(response, "Message ID is invalid.");
      return;
    }

    const message = await MessageModel.findByIdAndDelete(request.params.id)
      .select("_id")
      .lean();
    if (!message) {
      notFound(response, "Message not found.");
      return;
    }

    response.status(200).json({
      success: true,
      data: { deleted: true },
    });
  }

  return {
    createMessage,
    getMessages,
    getMessageById,
    updateMessageReadStatus,
    deleteMessage,
  };
}
