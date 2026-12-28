import Skill from "../models/Skill.js";
import {
  hasOnlyQueryParameters,
  invalidQuery,
  isValidMongoId,
  notFound,
} from "../utils/publicApi.js";

const publicSkillFields = "_id name category description displayOrder";

export function createSkillController(SkillModel = Skill) {
  async function getSkills(request, response) {
    if (
      !hasOnlyQueryParameters(request.query, ["category"]) ||
      (request.query.category !== undefined &&
        (typeof request.query.category !== "string" ||
          !request.query.category.trim() ||
          request.query.category.trim().length > 60))
    ) {
      invalidQuery(response, "Category query parameter is invalid.");
      return;
    }

    const filter = {};
    if (request.query.category !== undefined) {
      filter.category = request.query.category.trim();
    }

    const skills = await SkillModel.find(filter)
      .select(publicSkillFields)
      .sort({ displayOrder: 1, name: 1, _id: 1 })
      .lean();

    response.status(200).json({ success: true, data: { skills } });
  }

  async function getSkillCategories(_request, response) {
    if (!hasOnlyQueryParameters(_request.query, [])) {
      invalidQuery(response, "Skill categories do not support query parameters.");
      return;
    }

    const categories = await SkillModel.distinct("category");
    response.status(200).json({
      success: true,
      data: {
        categories: [
          ...new Set(categories.filter((value) => typeof value === "string")),
        ].sort((left, right) => left.localeCompare(right)),
      },
    });
  }

  async function getSkillById(request, response) {
    const { id } = request.params;
    if (!hasOnlyQueryParameters(request.query, [])) {
      invalidQuery(response, "Skill details do not support query parameters.");
      return;
    }
    if (!isValidMongoId(id)) {
      invalidQuery(response, "Skill ID is invalid.");
      return;
    }

    const skill = await SkillModel.findById(id)
      .select(publicSkillFields)
      .lean();
    if (!skill) {
      notFound(response, "Skill not found.");
      return;
    }

    response.status(200).json({ success: true, data: { skill } });
  }

  return { getSkills, getSkillCategories, getSkillById };
}
