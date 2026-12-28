import assert from "node:assert/strict";
import express from "express";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import errorHandler from "../src/middleware/errorHandler.js";
import notFound from "../src/middleware/notFound.js";
import { createContactRouter } from "../src/routes/contactRoutes.js";

const validConfig = {
  PUBLIC_CONTACT_EMAIL: "contact@example.test",
  PUBLIC_CONTACT_PHONE: "+1 (555) 010-9999",
  PUBLIC_CONTACT_GITHUB_URL: "https://github.com/example-profile",
  PUBLIC_CONTACT_LINKEDIN_URL: "https://www.linkedin.com/in/example-profile",
  MONGODB_URI: "must-not-be-returned",
  PRIVATE_API_KEY: "must-not-be-returned",
};

let server;
let baseUrl;

async function listenWithConfig(config) {
  const app = express();
  app.use("/api", createContactRouter(config));
  app.use(notFound);
  app.use(errorHandler);

  const listener = createServer(app);
  await new Promise((resolve, reject) => {
    listener.once("error", reject);
    listener.listen(0, "127.0.0.1", resolve);
  });
  return listener;
}

before(async () => {
  server = await listenWithConfig(validConfig);
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server?.listening) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test("returns only validated public contact fields", async () => {
  const response = await fetch(`${baseUrl}/api/contact`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    success: true,
    data: {
      contact: {
        email: "contact@example.test",
        phone: "+1 (555) 010-9999",
        githubUrl: "https://github.com/example-profile",
        linkedinUrl: "https://www.linkedin.com/in/example-profile",
      },
    },
  });

  const invalidQuery = await fetch(`${baseUrl}/api/contact?private=true`);
  assert.equal(invalidQuery.status, 400);
  assert.deepEqual(await invalidQuery.json(), {
    success: false,
    message: "Contact information does not support query parameters.",
  });
});

test("returns a safe unavailable response for missing or invalid contact configuration", async () => {
  const invalidConfigs = [
    {},
    { ...validConfig, PUBLIC_CONTACT_EMAIL: "invalid" },
    { ...validConfig, PUBLIC_CONTACT_PHONE: 1234567890 },
    { ...validConfig, PUBLIC_CONTACT_GITHUB_URL: "http://github.com/profile" },
    { ...validConfig, PUBLIC_CONTACT_GITHUB_URL: "https://example.test/profile" },
    {
      ...validConfig,
      PUBLIC_CONTACT_LINKEDIN_URL: "https://linkedin.com",
    },
  ];

  for (const config of invalidConfigs) {
    const invalidServer = await listenWithConfig(config);
    try {
      const response = await fetch(
        `http://127.0.0.1:${invalidServer.address().port}/api/contact`,
      );
      assert.equal(response.status, 503);
      assert.deepEqual(await response.json(), {
        success: false,
        message: "Public contact information is not configured correctly.",
      });
    } finally {
      await new Promise((resolve, reject) => {
        invalidServer.close((error) => (error ? reject(error) : resolve()));
      });
    }
  }
});
