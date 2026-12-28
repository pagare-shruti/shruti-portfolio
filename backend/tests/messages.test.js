import assert from "node:assert/strict";
import argon2 from "argon2";
import express from "express";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import Admin from "../src/models/Admin.js";
import Message from "../src/models/Message.js";
import errorHandler from "../src/middleware/errorHandler.js";
import notFound from "../src/middleware/notFound.js";
import { createLoginRateLimiter } from "../src/middleware/loginRateLimiter.js";
import { createAdminRouter } from "../src/routes/adminRoutes.js";
import { createMessageRouter } from "../src/routes/messageRoutes.js";

const adminId = "0000000000000000000000a1";
const messageId = "0000000000000000000000b1";
const readMessageId = "0000000000000000000000b2";
const missingMessageId = "0000000000000000000000b9";

function createQuery(value, { single = false, initialSelect = "" } = {}) {
  const query = {
    selection: initialSelect,
    select(fields) {
      this.selection = fields;
      return this;
    },
    sort() {
      return this;
    },
    skip() {
      return this;
    },
    limit() {
      return this;
    },
    lean() {
      return this;
    },
    then(resolve, reject) {
      return Promise.resolve(value).then(resolve, reject);
    },
  };
  if (single) {
    query.single = true;
  }
  return query;
}

function createAdminMock(passwordHash) {
  const record = {
    _id: adminId,
    name: "Configured Operator",
    email: "operator@example.test",
    passwordHash,
    role: "admin",
    accountStatus: "active",
  };
  const calls = { findOne: 0, findById: 0 };

  return {
    schema: Admin.schema,
    calls,
    record,
    findOne(filter) {
      calls.findOne += 1;
      const found =
        filter.email === record.email &&
        filter.accountStatus === record.accountStatus
          ? {
              _id: record._id,
              name: record.name,
              role: record.role,
              accountStatus: record.accountStatus,
              passwordHash: record.passwordHash,
            }
          : null;
      return createQuery(found, { single: true, initialSelect: "+passwordHash" });
    },
    findById(id) {
      calls.findById += 1;
      const found =
        id === record._id
          ? {
              _id: record._id,
              role: record.role,
              accountStatus: record.accountStatus,
            }
          : null;
      return createQuery(found, { single: true });
    },
  };
}

function createMessageMock() {
  const records = [
    {
      _id: messageId,
      senderName: "Portfolio Visitor",
      email: "visitor@example.test",
      subject: "Newest",
      message: "Hello",
      isRead: false,
      submittedAt: new Date("2025-03-01T00:00:00.000Z"),
      createdAt: new Date("2025-03-01T00:00:00.000Z"),
      passwordHash: "must-not-leak",
    },
    {
      _id: readMessageId,
      senderName: "Second Visitor",
      email: "second@example.test",
      subject: "Older",
      message: "Already read",
      isRead: true,
      submittedAt: new Date("2025-02-01T00:00:00.000Z"),
      createdAt: new Date("2025-02-01T00:00:00.000Z"),
    },
    {
      _id: missingMessageId,
      senderName: "Third Visitor",
      email: "third@example.test",
      subject: "Oldest",
      message: "Unread too",
      isRead: false,
      submittedAt: new Date("2025-01-01T00:00:00.000Z"),
      createdAt: new Date("2025-01-01T00:00:00.000Z"),
    },
  ];
  const calls = {
    create: 0,
    find: 0,
    findById: 0,
    findByIdAndUpdate: 0,
    findByIdAndDelete: 0,
  };
  let shouldFail = false;

  function available() {
    if (shouldFail) {
      throw new Error("private database failure detail");
    }
  }

  class MessageQuery {
    constructor(results, single = false) {
      this.results = results;
      this.single = single;
      this.projection = [];
      this.offset = 0;
      this.maximum = Infinity;
    }

    select(fields) {
      this.projection = fields.split(" ");
      return this;
    }

    sort(order) {
      this.results.sort(
        (left, right) =>
          right.submittedAt - left.submittedAt ||
          right._id.localeCompare(left._id),
      );
      assert.deepEqual(order, { submittedAt: -1, _id: -1 });
      return this;
    }

    skip(value) {
      this.offset = value;
      return this;
    }

    limit(value) {
      this.maximum = value;
      return this;
    }

    lean() {
      return this;
    }

    then(resolve, reject) {
      const data = this.results
        .slice(this.offset, this.offset + this.maximum)
        .map((record) =>
          Object.fromEntries(
            Object.entries(record).filter(
              ([key]) => key === "_id" || this.projection.includes(key),
            ),
          ),
        );
      return Promise.resolve(this.single ? data[0] ?? null : data).then(
        resolve,
        reject,
      );
    }
  }

  return {
    schema: Message.schema,
    records,
    calls,
    set shouldFail(value) {
      shouldFail = value;
    },
    async create(fields) {
      available();
      calls.create += 1;
      const created = {
        _id: "0000000000000000000000c1",
        ...fields,
        isRead: false,
        submittedAt: new Date(),
        createdAt: new Date(),
      };
      records.push(created);
      return created;
    },
    find(filter) {
      available();
      calls.find += 1;
      return new MessageQuery(
        records.filter((record) =>
          Object.entries(filter).every(([key, value]) => record[key] === value),
        ),
      );
    },
    countDocuments(filter) {
      available();
      return Promise.resolve(
        records.filter((record) =>
          Object.entries(filter).every(([key, value]) => record[key] === value),
        ).length,
      );
    },
    findById(id) {
      available();
      calls.findById += 1;
      return new MessageQuery(
        records.filter((record) => record._id === id),
        true,
      );
    },
    findByIdAndUpdate(id, update) {
      available();
      calls.findByIdAndUpdate += 1;
      const record = records.find((item) => item._id === id);
      if (record) {
        record.isRead = update.isRead;
      }
      return new MessageQuery(record ? [record] : [], true);
    },
    findByIdAndDelete(id) {
      available();
      calls.findByIdAndDelete += 1;
      const index = records.findIndex((item) => item._id === id);
      const [record] = index < 0 ? [] : records.splice(index, 1);
      return new MessageQuery(record ? [{ _id: record._id }] : [], true);
    },
  };
}

let server;
let baseUrl;
let adminModel;
let messageModel;
let accessToken;

before(async () => {
  const passwordHash = await argon2.hash("Strong-Test-Password-93", {
    type: argon2.argon2id,
  });
  adminModel = createAdminMock(passwordHash);
  messageModel = createMessageMock();

  const app = express();
  app.use(express.json({ limit: "100kb" }));
  const adminApi = createAdminRouter({
    AdminModel: adminModel,
    loginRateLimiter: createLoginRateLimiter({ maxAttempts: 5 }),
  });
  app.use("/api", adminApi.router);
  app.use(
    "/api",
    createMessageRouter({
      MessageModel: messageModel,
      authenticate: adminApi.requireAdmin,
    }),
  );
  app.use(notFound);
  app.use(errorHandler);

  server = createServer(app);
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server?.listening) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

async function login(email, password) {
  return fetch(`${baseUrl}/api/admin/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
}

function authorizationHeaders() {
  return { authorization: `Bearer ${accessToken}` };
}

test("accepts valid public contact messages and rejects invalid or mass-assigned input", async () => {
  const response = await fetch(`${baseUrl}/api/messages`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: "Portfolio Visitor",
      email: " VISITOR@EXAMPLE.TEST ",
      subject: " Collaboration ",
      message: " Hello there ",
    }),
  });
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), {
    success: true,
    data: { received: true },
  });
  assert.deepEqual(messageModel.records.at(-1), {
    _id: "0000000000000000000000c1",
    senderName: "Portfolio Visitor",
    email: "visitor@example.test",
    subject: "Collaboration",
    message: "Hello there",
    isRead: false,
    submittedAt: messageModel.records.at(-1).submittedAt,
    createdAt: messageModel.records.at(-1).createdAt,
  });

  for (const body of [
    {},
    {
      name: "Name",
      email: "invalid",
      subject: "Subject",
      message: "Message",
    },
    {
      name: "Name",
      email: "person@example.test",
      subject: "Subject",
      message: " ",
    },
    {
      name: "Name",
      email: "person@example.test",
      subject: "Subject",
      message: "Message",
      isRead: true,
    },
  ]) {
    const invalid = await fetch(`${baseUrl}/api/messages`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.equal(invalid.status, 400);
    assert.equal((await invalid.json()).success, false);
  }
  const queryInput = await fetch(`${baseUrl}/api/messages?unexpected=value`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: "Name",
      email: "person@example.test",
      subject: "Subject",
      message: "Message",
    }),
  });
  assert.equal(queryInput.status, 400);
  const malformedJson = await fetch(`${baseUrl}/api/messages`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{",
  });
  assert.equal(malformedJson.status, 400);
  assert.deepEqual(await malformedJson.json(), {
    success: false,
    message: "Request body must be valid JSON.",
  });
  assert.equal(messageModel.calls.create, 1);
});

test("requires admin auth and issues generic Argon2id login failures", async () => {
  const beforeUnauthorized = messageModel.calls.find;
  const unauthorized = await fetch(`${baseUrl}/api/messages`);
  assert.equal(unauthorized.status, 401);
  assert.deepEqual(await unauthorized.json(), {
    success: false,
    message: "Authentication required.",
  });
  assert.equal(messageModel.calls.find, beforeUnauthorized);
  for (const [path, method, body] of [
    [`/api/messages/${messageId}`, "GET"],
    [`/api/messages/${messageId}/read`, "PATCH", { isRead: true }],
    [`/api/messages/${messageId}`, "DELETE"],
  ]) {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    assert.equal(response.status, 401, `${method} ${path}`);
  }
  assert.equal(messageModel.calls.findById, 0);
  assert.equal(messageModel.calls.findByIdAndUpdate, 0);
  assert.equal(messageModel.calls.findByIdAndDelete, 0);

  const successfulLogin = await login(
    "OPERATOR@EXAMPLE.TEST",
    "Strong-Test-Password-93",
  );
  assert.equal(successfulLogin.status, 200);
  const body = await successfulLogin.json();
  accessToken = body.data.accessToken;
  assert.equal(body.data.tokenType, "Bearer");
  assert.equal(body.data.admin.id, adminId);
  assert.equal("passwordHash" in body.data.admin, false);
  assert.equal(JSON.stringify(body).includes("passwordHash"), false);

  const incorrect = await login("operator@example.test", "incorrect");
  assert.equal(incorrect.status, 401);
  assert.deepEqual(await incorrect.json(), {
    success: false,
    message: "Invalid email or password.",
  });
  const unknown = await login("unknown@example.test", "incorrect");
  assert.equal(unknown.status, 401);
  assert.deepEqual(await unknown.json(), {
    success: false,
    message: "Invalid email or password.",
  });
  const invalid = await login("bad-email", "x");
  assert.equal(invalid.status, 400);
});

test("lists, filters, retrieves, marks, and deletes messages using authenticated access", async () => {
  const headers = authorizationHeaders();
  const paged = await fetch(`${baseUrl}/api/messages?page=1&limit=1`, {
    headers,
  });
  assert.equal(paged.status, 200);
  const pageBody = await paged.json();
  assert.equal(pageBody.data.messages[0].subject, "Collaboration");
  assert.deepEqual(pageBody.data.pagination, {
    page: 1,
    limit: 1,
    total: 4,
    totalPages: 4,
  });
  assert.equal("passwordHash" in pageBody.data.messages[0], false);

  const unread = await fetch(`${baseUrl}/api/messages?isRead=false`, {
    headers,
  });
  assert.equal((await unread.json()).data.pagination.total, 3);
  const read = await fetch(`${baseUrl}/api/messages?isRead=true`, { headers });
  assert.equal((await read.json()).data.pagination.total, 1);

  const detail = await fetch(`${baseUrl}/api/messages/${messageId}`, {
    headers,
  });
  assert.equal(detail.status, 200);
  assert.equal((await detail.json()).data.message._id, messageId);

  const invalid = await fetch(`${baseUrl}/api/messages/not-an-id`, {
    headers,
  });
  assert.equal(invalid.status, 400);
  const callsBeforeInvalidPatch = messageModel.calls.findByIdAndUpdate;
  const invalidPatchId = await fetch(
    `${baseUrl}/api/messages/not-an-id/read`,
    {
      method: "PATCH",
      headers: { ...headers, "content-type": "application/json" },
      body: JSON.stringify({ isRead: true }),
    },
  );
  assert.equal(invalidPatchId.status, 400);
  assert.equal(
    messageModel.calls.findByIdAndUpdate,
    callsBeforeInvalidPatch,
  );
  const invalidDeleteId = await fetch(`${baseUrl}/api/messages/not-an-id`, {
    method: "DELETE",
    headers,
  });
  assert.equal(invalidDeleteId.status, 400);
  const missing = await fetch(
    `${baseUrl}/api/messages/0000000000000000000000ff`,
    { headers },
  );
  assert.equal(missing.status, 404);

  const updated = await fetch(`${baseUrl}/api/messages/${messageId}/read`, {
    method: "PATCH",
    headers: { ...headers, "content-type": "application/json" },
    body: JSON.stringify({ isRead: true }),
  });
  assert.equal(updated.status, 200);
  assert.equal((await updated.json()).data.message.isRead, true);

  const invalidUpdate = await fetch(
    `${baseUrl}/api/messages/${messageId}/read`,
    {
      method: "PATCH",
      headers: { ...headers, "content-type": "application/json" },
      body: JSON.stringify({ isRead: true, subject: "mass assignment" }),
    },
  );
  assert.equal(invalidUpdate.status, 400);

  const deleted = await fetch(`${baseUrl}/api/messages/${messageId}`, {
    method: "DELETE",
    headers,
  });
  assert.equal(deleted.status, 200);
  assert.deepEqual(await deleted.json(), {
    success: true,
    data: { deleted: true },
  });
  assert.equal(messageModel.records.some(({ _id }) => _id === messageId), false);
  assert.equal(messageModel.records.length, 3);
});

test("rejects invalid pagination, rate limits login attempts, and revokes sessions on logout", async () => {
  for (const query of ["?page=0", "?limit=101", "?isRead=maybe", "?unknown=x"]) {
    const response = await fetch(`${baseUrl}/api/messages${query}`, {
      headers: authorizationHeaders(),
    });
    assert.equal(response.status, 400, query);
  }

  const tooManyOne = await login("operator@example.test", "incorrect");
  const tooManyTwo = await login("operator@example.test", "incorrect");
  assert.equal(tooManyOne.status, 401);
  assert.equal(tooManyTwo.status, 429);

  const logout = await fetch(`${baseUrl}/api/admin/logout`, {
    method: "POST",
    headers: authorizationHeaders(),
  });
  assert.equal(logout.status, 200);
  assert.deepEqual(await logout.json(), {
    success: true,
    data: { message: "Logged out." },
  });

  const revoked = await fetch(`${baseUrl}/api/messages`, {
    headers: authorizationHeaders(),
  });
  assert.equal(revoked.status, 401);
});

test("sanitizes message database failures", async () => {
  messageModel.shouldFail = true;
  const response = await fetch(`${baseUrl}/api/messages`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: "Visitor",
      email: "visitor@example.test",
      subject: "Hello",
      message: "Message body",
    }),
  });
  messageModel.shouldFail = false;

  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), {
    success: false,
    message: "Internal server error.",
  });
});
