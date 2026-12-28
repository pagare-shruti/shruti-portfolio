import mongoose from "mongoose";
import Skill from "./Skill.js";

const { Schema } = mongoose;

const projectCategories = [
  "Data Analytics",
  "Artificial Intelligence",
  "Machine Learning",
  "Web Development",
  "Android Development",
  "Database Management",
];

function isHttpsUrl(value) {
  if (!value) {
    return true;
  }

  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function isGitHubRepositoryUrl(value) {
  if (!isHttpsUrl(value)) {
    return false;
  }

  try {
    const url = new URL(value);
    return (
      ["github.com", "www.github.com"].includes(url.hostname.toLowerCase()) &&
      /^\/[^/]+\/[^/]+(?:\/.*)?$/.test(url.pathname)
    );
  } catch {
    return false;
  }
}

function isHttpsUrlOrLocalPath(value) {
  return (
    !value ||
    (value.startsWith("/") && !value.startsWith("//")) ||
    isHttpsUrl(value)
  );
}

const projectSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 160,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      maxlength: 180,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 5000,
    },
    technologies: {
      type: [{ type: Schema.Types.ObjectId, ref: "Skill" }],
      default: [],
      validate: {
        validator: async function validateSkillReferences(skillIds) {
          if (skillIds.length === 0) {
            return true;
          }

          const existingSkillCount = await Skill.countDocuments({
            _id: { $in: skillIds },
          });
          return existingSkillCount === skillIds.length;
        },
        message:
          "Technologies must contain unique IDs of existing skills.",
      },
    },
    category: {
      type: String,
      required: true,
      enum: projectCategories,
    },
    thumbnail: {
      type: String,
      trim: true,
      maxlength: 2048,
      validate: {
        validator: isHttpsUrlOrLocalPath,
        message: "Thumbnail must be an HTTPS URL or an app-owned path.",
      },
    },
    githubUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
      validate: {
        validator: isGitHubRepositoryUrl,
        message: "GitHub URL must point to a repository over HTTPS.",
      },
    },
    liveDemoUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
      validate: {
        validator: isHttpsUrl,
        message: "Live demo URL must use HTTPS.",
      },
    },
    featured: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
    },
  },
  { timestamps: true, collection: "projects" },
);

projectSchema.index({ slug: 1 }, { unique: true });
projectSchema.index({
  status: 1,
  featured: 1,
  createdAt: -1,
  _id: -1,
});

const Project =
  mongoose.models.Project || mongoose.model("Project", projectSchema);

export default Project;
