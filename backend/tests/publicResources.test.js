import assert from "node:assert/strict";
import express from "express";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import Certification from "../src/models/Certification.js";
import Education from "../src/models/Education.js";
import Skill from "../src/models/Skill.js";
import errorHandler from "../src/middleware/errorHandler.js";
import notFound from "../src/middleware/notFound.js";
import { createCertificationRouter } from "../src/routes/certificationRoutes.js";
import { createEducationRouter } from "../src/routes/educationRoutes.js";
import { createSkillRouter } from "../src/routes/skillRoutes.js";
import { createMockModel } from "./helpers/mockModel.js";

const skillRecords = [
  {
    _id: "000000000000000000000001",
    name: "Node.js",
    category: "Backend",
    description: "Server-side JavaScript",
    displayOrder: 2,
    privateNotes: "not public",
  },
  {
    _id: "000000000000000000000002",
    name: "JavaScript",
    category: "Frontend",
    description: "Programming language",
    displayOrder: 1,
  },
  {
    _id: "000000000000000000000003",
    name: "Express",
    category: "Backend",
    description: "Web framework",
    displayOrder: 3,
  },
];

const educationRecords = [
  {
    _id: "000000000000000000000011",
    institution: "Current University",
    degree: "Bachelor",
    fieldOfStudy: "Computer Science",
    startYear: 2023,
    isCurrent: true,
    description: "Currently enrolled",
    internalNotes: "not public",
  },
  {
    _id: "000000000000000000000012",
    institution: "Previous School",
    degree: "High School",
    fieldOfStudy: "Science",
    startYear: 2019,
    endYear: 2021,
    isCurrent: false,
    description: "Completed",
  },
  {
    _id: "000000000000000000000013",
    institution: "Another University",
    degree: "Diploma",
    fieldOfStudy: "IT",
    startYear: 2022,
    endYear: 2023,
    isCurrent: false,
    description: "Completed",
  },
];

const certificationRecords = [
  {
    _id: "000000000000000000000021",
    name: "Cloud Fundamentals",
    issuingOrganization: "Cloud Org",
    issueDate: new Date("2025-03-01T00:00:00.000Z"),
    credentialUrl: "https://example.com/cert/1",
    certificateImage: "/certs/1.png",
    internalNotes: "not public",
  },
  {
    _id: "000000000000000000000022",
    name: "JavaScript Basics",
    issuingOrganization: "Learning Org",
    issueDate: new Date("2024-06-01T00:00:00.000Z"),
    credentialUrl: "https://example.com/cert/2",
    certificateImage: "/certs/2.png",
  },
  {
    _id: "000000000000000000000023",
    name: "Cloud Security",
    issuingOrganization: "Cloud Org",
    issueDate: new Date("2023-08-01T00:00:00.000Z"),
    credentialUrl: "https://example.com/cert/3",
    certificateImage: "/certs/3.png",
  },
];

let server;
let baseUrl;
let skills;
let education;
let certifications;

before(async () => {
  skills = createMockModel(Skill.schema, skillRecords);
  education = createMockModel(Education.schema, educationRecords);
  certifications = createMockModel(Certification.schema, certificationRecords);

  const app = express();
  app.use("/api", createSkillRouter(skills));
  app.use("/api", createEducationRouter(education));
  app.use("/api", createCertificationRouter(certifications));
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

test("skills list, category filter, distinct categories, and public fields", async () => {
  const allResponse = await fetch(`${baseUrl}/api/skills`);
  assert.equal(allResponse.status, 200);
  const allBody = await allResponse.json();
  assert.equal(allBody.success, true);
  assert.deepEqual(
    allBody.data.skills.map(({ name }) => name),
    ["JavaScript", "Node.js", "Express"],
  );
  assert.equal("privateNotes" in allBody.data.skills[0], false);

  const filtered = await fetch(
    `${baseUrl}/api/skills?category=${encodeURIComponent("Backend")}`,
  );
  assert.deepEqual(
    (await filtered.json()).data.skills.map(({ name }) => name),
    ["Node.js", "Express"],
  );

  const categories = await fetch(`${baseUrl}/api/skills/categories`);
  assert.deepEqual((await categories.json()).data.categories, [
    "Backend",
    "Frontend",
  ]);
});

test("skill details validate IDs, return 404 for missing records, and return empty lists", async () => {
  const valid = await fetch(
    `${baseUrl}/api/skills/000000000000000000000001`,
  );
  assert.equal(valid.status, 200);
  assert.equal((await valid.json()).data.skill.name, "Node.js");

  const callsBeforeInvalid = skills.calls.findById;
  const invalid = await fetch(`${baseUrl}/api/skills/not-an-object-id`);
  assert.equal(invalid.status, 400);
  assert.equal(skills.calls.findById, callsBeforeInvalid);

  const missing = await fetch(
    `${baseUrl}/api/skills/000000000000000000000099`,
  );
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), {
    success: false,
    message: "Skill not found.",
  });

  const original = skills.records;
  skills.records = [];
  const empty = await fetch(`${baseUrl}/api/skills`);
  assert.deepEqual((await empty.json()).data.skills, []);
  skills.records = original;
});

test("education is sorted by start year and represents current education correctly", async () => {
  const response = await fetch(`${baseUrl}/api/education`);
  assert.equal(response.status, 200);
  const body = await response.json();

  assert.deepEqual(
    body.data.education.map(({ startYear }) => startYear),
    [2023, 2022, 2019],
  );
  assert.equal(body.data.education[0].isCurrent, true);
  assert.equal(body.data.education[0].endYear, null);
  assert.equal("internalNotes" in body.data.education[0], false);

  const valid = await fetch(
    `${baseUrl}/api/education/000000000000000000000011`,
  );
  assert.equal((await valid.json()).data.education.endYear, null);

  const callsBeforeInvalid = education.calls.findById;
  const invalid = await fetch(`${baseUrl}/api/education/nope`);
  assert.equal(invalid.status, 400);
  assert.equal(education.calls.findById, callsBeforeInvalid);

  const missing = await fetch(
    `${baseUrl}/api/education/000000000000000000000099`,
  );
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), {
    success: false,
    message: "Education record not found.",
  });

  const original = education.records;
  education.records = [];
  const empty = await fetch(`${baseUrl}/api/education`);
  assert.deepEqual((await empty.json()).data.education, []);
  education.records = original;
});

test("certifications paginate, filter issuers, sort by issue date, and limit latest results", async () => {
  const response = await fetch(
    `${baseUrl}/api/certifications?page=2&limit=1`,
  );
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.data.certifications[0].name, "JavaScript Basics");
  assert.deepEqual(body.data.pagination, {
    page: 2,
    limit: 1,
    total: 3,
    totalPages: 3,
  });
  assert.equal("internalNotes" in body.data.certifications[0], false);

  const issuer = await fetch(
    `${baseUrl}/api/certifications?issuer=${encodeURIComponent("Cloud Org")}`,
  );
  assert.deepEqual(
    (await issuer.json()).data.certifications.map(({ name }) => name),
    ["Cloud Fundamentals", "Cloud Security"],
  );

  const latest = await fetch(`${baseUrl}/api/certifications/latest?limit=2`);
  assert.deepEqual(
    (await latest.json()).data.certifications.map(({ name }) => name),
    ["Cloud Fundamentals", "JavaScript Basics"],
  );

  const latestDefault = await fetch(`${baseUrl}/api/certifications/latest`);
  assert.equal((await latestDefault.json()).data.certifications.length, 3);

  const original = certifications.records;
  certifications.records = [];
  const empty = await fetch(`${baseUrl}/api/certifications`);
  const emptyBody = await empty.json();
  assert.deepEqual(emptyBody.data.certifications, []);
  assert.equal(emptyBody.data.pagination.total, 0);
  const latestEmpty = await fetch(`${baseUrl}/api/certifications/latest`);
  assert.deepEqual((await latestEmpty.json()).data.certifications, []);
  certifications.records = original;
});

test("certification IDs are validated and missing records return 404", async () => {
  const valid = await fetch(
    `${baseUrl}/api/certifications/000000000000000000000021`,
  );
  assert.equal(valid.status, 200);
  assert.equal(
    (await valid.json()).data.certification.name,
    "Cloud Fundamentals",
  );

  const callsBeforeInvalid = certifications.calls.findById;
  const invalid = await fetch(`${baseUrl}/api/certifications/invalid`);
  assert.equal(invalid.status, 400);
  assert.equal(certifications.calls.findById, callsBeforeInvalid);

  const missing = await fetch(
    `${baseUrl}/api/certifications/000000000000000000000099`,
  );
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), {
    success: false,
    message: "Certification not found.",
  });
});

test("rejects malformed queries and does not query unsupported featured certifications", async () => {
  const invalidRequests = [
    "/api/skills?category=",
    "/api/skills?category=Backend&category=Frontend",
    "/api/skills?unknown=x",
    "/api/education?unknown=x",
    "/api/certifications?page=0",
    "/api/certifications?limit=101",
    "/api/certifications?issuer=",
    "/api/certifications?unknown=x",
    "/api/certifications/latest?limit=0",
    "/api/certifications/latest?limit=101",
    "/api/certifications/latest?page=1",
  ];

  for (const path of invalidRequests) {
    const response = await fetch(`${baseUrl}${path}`);
    assert.equal(response.status, 400, path);
    const body = await response.json();
    assert.equal(body.success, false, path);
    assert.equal(typeof body.message, "string", path);
  }

  const callsBefore = certifications.calls.find;
  const featured = await fetch(`${baseUrl}/api/certifications/featured`);
  assert.equal(featured.status, 404);
  assert.deepEqual(await featured.json(), {
    success: false,
    message: "Featured certifications are not supported.",
  });
  assert.equal(certifications.calls.find, callsBefore);
});

test("returns sanitized errors when model queries fail", async () => {
  skills.failQueries = true;
  const response = await fetch(`${baseUrl}/api/skills`);
  skills.failQueries = false;

  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), {
    success: false,
    message: "Internal server error.",
  });
});
