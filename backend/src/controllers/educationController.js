import Education from "../models/Education.js";
import {
  hasOnlyQueryParameters,
  invalidQuery,
  isValidMongoId,
  notFound,
} from "../utils/publicApi.js";

const publicEducationFields =
  "_id institution degree fieldOfStudy startYear endYear isCurrent description";

function includeCurrentEndYear(education) {
  return {
    ...education,
    endYear: education.isCurrent ? null : education.endYear,
  };
}

export function createEducationController(EducationModel = Education) {
  async function getEducation(request, response) {
    if (!hasOnlyQueryParameters(request.query, [])) {
      invalidQuery(response, "Education does not support query parameters.");
      return;
    }

    const records = await EducationModel.find({})
      .select(publicEducationFields)
      .sort({ startYear: -1 })
      .lean();

    response.status(200).json({
      success: true,
      data: { education: records.map(includeCurrentEndYear) },
    });
  }

  async function getEducationById(request, response) {
    const { id } = request.params;
    if (!hasOnlyQueryParameters(request.query, [])) {
      invalidQuery(response, "Education details do not support query parameters.");
      return;
    }
    if (!isValidMongoId(id)) {
      invalidQuery(response, "Education ID is invalid.");
      return;
    }

    const education = await EducationModel.findById(id)
      .select(publicEducationFields)
      .lean();
    if (!education) {
      notFound(response, "Education record not found.");
      return;
    }

    response.status(200).json({
      success: true,
      data: { education: includeCurrentEndYear(education) },
    });
  }

  return { getEducation, getEducationById };
}
