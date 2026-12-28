import Project from "../models/Project.js";

const publicProjectFields =
  "title slug description technologies category thumbnail githubUrl liveDemoUrl featured createdAt";
const publicSkillFields = "name category description displayOrder";
const maxPageSize = 100;
const maxSearchLength = 100;

function invalidQuery(response, message) {
  response.status(400).json({
    success: false,
    error: { code: "INVALID_QUERY", message },
  });
}

function parsePositiveInteger(
  value,
  defaultValue,
  maximum = Number.MAX_SAFE_INTEGER,
) {
  if (value === undefined) {
    return defaultValue;
  }

  if (
    typeof value !== "string" ||
    !/^[1-9]\d*$/.test(value) ||
    !Number.isSafeInteger(Number(value)) ||
    Number(value) > maximum
  ) {
    return null;
  }

  return Number(value);
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildProjectFilter(query, ProjectModel) {
  const allowedParameters = new Set([
    "page",
    "limit",
    "category",
    "featured",
    "search",
  ]);
  if (Object.keys(query).some((key) => !allowedParameters.has(key))) {
    return { error: "Unsupported query parameter." };
  }

  const page = parsePositiveInteger(query.page, 1);
  if (page === null) {
    return { error: "Page must be a positive safe integer." };
  }

  const limit = parsePositiveInteger(query.limit, 10, maxPageSize);
  if (limit === null) {
    return { error: `Limit must be an integer between 1 and ${maxPageSize}.` };
  }
  if (!Number.isSafeInteger((page - 1) * limit)) {
    return { error: "Page and limit produce an invalid offset." };
  }

  const filter = { status: "published" };
  if (query.category !== undefined) {
    if (
      typeof query.category !== "string" ||
      !ProjectModel.schema
        .path("category")
        .enumValues.includes(query.category)
    ) {
      return { error: "Category is invalid." };
    }
    filter.category = query.category;
  }

  if (query.featured !== undefined) {
    if (query.featured !== "true" && query.featured !== "false") {
      return { error: "Featured must be true or false." };
    }
    filter.featured = query.featured === "true";
  }

  if (query.search !== undefined) {
    if (
      typeof query.search !== "string" ||
      !query.search.trim() ||
      query.search.trim().length > maxSearchLength
    ) {
      return {
        error: `Search must contain 1 to ${maxSearchLength} characters.`,
      };
    }

    const keyword = new RegExp(escapeRegex(query.search.trim()), "i");
    filter.$or = [{ title: keyword }, { description: keyword }];
  }

  return { page, limit, filter };
}

export function createProjectController(ProjectModel = Project) {
  async function getProjects(request, response) {
    const parsed = buildProjectFilter(request.query, ProjectModel);
    if (parsed.error) {
      invalidQuery(response, parsed.error);
      return;
    }

    const { page, limit, filter } = parsed;
    const [projects, total] = await Promise.all([
      ProjectModel.find(filter)
        .select(publicProjectFields)
        .populate({ path: "technologies", select: publicSkillFields })
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ProjectModel.countDocuments(filter),
    ]);

    response.status(200).json({
      success: true,
      data: {
        projects,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  }

  async function getProjectBySlug(request, response) {
    const project = await ProjectModel.findOne({
      slug: request.params.slug,
      status: "published",
    })
      .select(publicProjectFields)
      .populate({ path: "technologies", select: publicSkillFields })
      .lean();

    if (!project) {
      response.status(404).json({
        success: false,
        error: { code: "PROJECT_NOT_FOUND", message: "Project not found." },
      });
      return;
    }

    response.status(200).json({ success: true, data: { project } });
  }

  return { getProjects, getProjectBySlug };
}

export { buildProjectFilter };
