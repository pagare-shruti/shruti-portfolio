import assert from "node:assert/strict";
import express from "express";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import Project from "../src/models/Project.js";
import { createProjectRouter } from "../src/routes/projectRoutes.js";

const projects = [
  {
    _id: "p1",
    title: "Analytics Dashboard",
    slug: "analytics-dashboard",
    description: "Interactive data visualization",
    technologies: [
      {
        name: "JavaScript",
        category: "Frontend",
        description: "Client-side language",
        displayOrder: 1,
        createdAt: new Date(),
      },
    ],
    category: "Data Analytics",
    thumbnail: "/dashboard.png",
    githubUrl: "https://github.com/example/dashboard",
    liveDemoUrl: "https://example.com/dashboard",
    featured: true,
    status: "published",
    createdAt: new Date("2025-03-01T00:00:00.000Z"),
    internalNotes: "not public",
  },
  {
    _id: "p2",
    title: "Machine Learning Classifier",
    slug: "ml-classifier",
    description: "Text classification model",
    technologies: [],
    category: "Machine Learning",
    featured: false,
    status: "published",
    createdAt: new Date("2025-02-01T00:00:00.000Z"),
  },
  {
    _id: "p3",
    title: "Private Dashboard",
    slug: "private-dashboard",
    description: "Unpublished analytics project",
    technologies: [],
    category: "Data Analytics",
    featured: true,
    status: "draft",
    createdAt: new Date("2025-04-01T00:00:00.000Z"),
  },
  {
    _id: "p4",
    title: "Published Web Portfolio",
    slug: "web-portfolio",
    description: "Personal website",
    technologies: [],
    category: "Web Development",
    featured: false,
    status: "published",
    createdAt: new Date("2025-01-01T00:00:00.000Z"),
  },
];

function matches(project, filter) {
  if (project.status !== filter.status) return false;
  if (filter.slug && project.slug !== filter.slug) return false;
  if (filter.category && project.category !== filter.category) return false;
  if (filter.featured !== undefined && project.featured !== filter.featured) {
    return false;
  }
  if (
    filter.$or &&
    !filter.$or.some((condition) =>
      Object.entries(condition).some(([field, expression]) =>
        expression.test(project[field]),
      ),
    )
  ) {
    return false;
  }
  return true;
}

function createMockProjectModel() {
  const calls = { find: 0, count: 0, findOne: 0 };

  class MockQuery {
    constructor(records, single = false) {
      this.records = records;
      this.single = single;
      this.offset = 0;
      this.maximum = Infinity;
      this.projection = [];
      this.populatedFields = [];
    }

    select(fields) {
      this.projection = fields.split(" ");
      return this;
    }

    populate({ path, select }) {
      assert.equal(path, "technologies");
      this.populatedFields = select.split(" ");
      return this;
    }

    sort(order) {
      this.records.sort(
        (left, right) =>
          right.createdAt - left.createdAt ||
          right._id.localeCompare(left._id),
      );
      assert.deepEqual(order, { createdAt: -1, _id: -1 });
      return this;
    }

    skip(offset) {
      this.offset = offset;
      return this;
    }

    limit(maximum) {
      this.maximum = maximum;
      return this;
    }

    lean() {
      return this;
    }

    then(resolve, reject) {
      const selected = this.records
        .slice(this.offset, this.offset + this.maximum)
        .map((record) => {
          const result = Object.fromEntries(
            Object.entries(record).filter(
              ([key]) => key === "_id" || this.projection.includes(key),
            ),
          );
          if (Array.isArray(result.technologies)) {
            result.technologies = result.technologies.map((technology) =>
              Object.fromEntries(
                Object.entries(technology).filter(([key]) =>
                  this.populatedFields.includes(key),
                ),
              ),
            );
          }
          return result;
        });
      return Promise.resolve(this.single ? selected[0] ?? null : selected).then(
        resolve,
        reject,
      );
    }
  }

  return {
    calls,
    schema: Project.schema,
    find(filter) {
      calls.find += 1;
      return new MockQuery(projects.filter((project) => matches(project, filter)));
    },
    countDocuments(filter) {
      calls.count += 1;
      return Promise.resolve(
        projects.filter((project) => matches(project, filter)).length,
      );
    },
    findOne(filter) {
      calls.findOne += 1;
      const record = projects.find((project) => matches(project, filter));
      return new MockQuery(record ? [record] : [], true);
    },
  };
}

let server;
let baseUrl;
let model;

before(async () => {
  model = createMockProjectModel();
  const app = express();
  app.use("/api", createProjectRouter(model));
  const listener = createServer(app);
  await new Promise((resolve, reject) => {
    listener.once("error", reject);
    listener.listen(0, "127.0.0.1", resolve);
  });
  server = listener;
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server?.listening) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test("lists published projects, newest first, with pagination metadata", async () => {
  const response = await fetch(`${baseUrl}/api/projects`);
  assert.equal(response.status, 200);
  const body = await response.json();

  assert.equal(body.success, true);
  assert.deepEqual(
    body.data.projects.map(({ slug }) => slug),
    ["analytics-dashboard", "ml-classifier", "web-portfolio"],
  );
  assert.deepEqual(body.data.pagination, {
    page: 1,
    limit: 10,
    total: 3,
    totalPages: 1,
  });
  assert.equal("internalNotes" in body.data.projects[0], false);
  assert.equal(
    body.data.projects.some(({ slug }) => slug === "private-dashboard"),
    false,
  );
  assert.deepEqual(body.data.projects[0].technologies[0], {
    name: "JavaScript",
    category: "Frontend",
    description: "Client-side language",
    displayOrder: 1,
  });
  assert.equal("status" in body.data.projects[0], false);
});

test("supports pagination, category, featured, and keyword filters", async () => {
  const paged = await fetch(`${baseUrl}/api/projects?page=2&limit=1`);
  const pagedBody = await paged.json();
  assert.equal(pagedBody.data.projects[0].slug, "ml-classifier");
  assert.deepEqual(pagedBody.data.pagination, {
    page: 2,
    limit: 1,
    total: 3,
    totalPages: 3,
  });

  const category = await fetch(
    `${baseUrl}/api/projects?category=${encodeURIComponent("Data Analytics")}`,
  );
  assert.deepEqual(
    (await category.json()).data.projects.map(({ slug }) => slug),
    ["analytics-dashboard"],
  );

  const featured = await fetch(`${baseUrl}/api/projects?featured=true`);
  assert.deepEqual(
    (await featured.json()).data.projects.map(({ slug }) => slug),
    ["analytics-dashboard"],
  );

  const search = await fetch(`${baseUrl}/api/projects?search=TEXT`);
  assert.deepEqual(
    (await search.json()).data.projects.map(({ slug }) => slug),
    ["ml-classifier"],
  );

  const injection = await fetch(
    `${baseUrl}/api/projects?search=${encodeURIComponent(".*")}`,
  );
  assert.deepEqual((await injection.json()).data.projects, []);
});

test("gets a published project by slug and hides missing or unpublished projects", async () => {
  const found = await fetch(`${baseUrl}/api/projects/analytics-dashboard`);
  assert.equal(found.status, 200);
  assert.equal((await found.json()).data.project.slug, "analytics-dashboard");

  for (const slug of ["not-found", "private-dashboard"]) {
    const response = await fetch(`${baseUrl}/api/projects/${slug}`);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), {
      success: false,
      error: { code: "PROJECT_NOT_FOUND", message: "Project not found." },
    });
  }
});

test("rejects malformed or unsupported query parameters without database queries", async () => {
  const requests = [
    "?page=0",
    "?page=1.5",
    "?page=9007199254740992",
    "?page=9007199254740991&limit=2",
    "?limit=101",
    "?limit=NaN",
    "?category=Unknown",
    "?featured=yes",
    "?search=",
    `?search=${"a".repeat(101)}`,
    "?unexpected=value",
  ];

  for (const query of requests) {
    const previousFindCount = model.calls.find;
    const previousCountCount = model.calls.count;
    const response = await fetch(`${baseUrl}/api/projects${query}`);
    assert.equal(response.status, 400, query);
    assert.equal((await response.json()).success, false);
    assert.equal(model.calls.find, previousFindCount, query);
    assert.equal(model.calls.count, previousCountCount, query);
  }
});
