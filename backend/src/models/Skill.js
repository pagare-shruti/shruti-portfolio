import mongoose from "mongoose";

const { Schema } = mongoose;

async function assertSkillsAreUnused(skillIds) {
  if (skillIds.length === 0) {
    return;
  }

  const { default: Project } = await import("./Project.js");
  const project = await Project.exists({
    technologies: { $in: skillIds },
  });

  if (project) {
    const error = new Error(
      "Cannot delete a skill that is referenced by a project.",
    );
    error.code = "SKILL_IN_USE";
    throw error;
  }
}

async function assertQueryDeletionIsSafe(query) {
  const skillIds = await query.model.distinct("_id", query.getFilter());
  await assertSkillsAreUnused(skillIds);
}

const skillSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 60,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    displayOrder: {
      type: Number,
      min: 0,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: "Display order must be a non-negative integer.",
      },
    },
  },
  { timestamps: true, collection: "skills" },
);

skillSchema.index(
  { name: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } },
);
skillSchema.index({ category: 1, displayOrder: 1, name: 1 });

skillSchema.pre(
  "deleteOne",
  { document: true, query: false },
  async function preventReferencedDocumentDeletion() {
    await assertSkillsAreUnused([this._id]);
  },
);

for (const operation of ["deleteOne", "deleteMany", "findOneAndDelete"]) {
  skillSchema.pre(
    operation,
    { document: false, query: true },
    async function preventReferencedQueryDeletion() {
      await assertQueryDeletionIsSafe(this);
    },
  );
}

const Skill = mongoose.models.Skill || mongoose.model("Skill", skillSchema);

export default Skill;
