import Certification from "../models/Certification.js";
import {
  hasOnlyQueryParameters,
  invalidQuery,
  isValidMongoId,
  notFound,
  parsePositiveInteger,
} from "../utils/publicApi.js";

const publicCertificationFields =
  "_id name issuingOrganization issueDate credentialUrl certificateImage";
const maxPageSize = 100;
const latestDefaultLimit = 3;

function parsePagination(query) {
  if (!hasOnlyQueryParameters(query, ["page", "limit", "issuer"])) {
    return { error: "Unsupported certification query parameter." };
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

  const filter = {};
  if (query.issuer !== undefined) {
    if (
      typeof query.issuer !== "string" ||
      !query.issuer.trim() ||
      query.issuer.trim().length > 200
    ) {
      return { error: "Issuer must contain 1 to 200 characters." };
    }
    filter.issuingOrganization = query.issuer.trim();
  }

  return { page, limit, filter };
}

export function createCertificationController(
  CertificationModel = Certification,
) {
  async function getCertifications(request, response) {
    const parsed = parsePagination(request.query);
    if (parsed.error) {
      invalidQuery(response, parsed.error);
      return;
    }

    const { page, limit, filter } = parsed;
    const [certifications, total] = await Promise.all([
      CertificationModel.find(filter)
        .select(publicCertificationFields)
        .sort({ issueDate: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      CertificationModel.countDocuments(filter),
    ]);

    response.status(200).json({
      success: true,
      data: {
        certifications,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  }

  async function getCertificationById(request, response) {
    const { id } = request.params;
    if (!hasOnlyQueryParameters(request.query, [])) {
      invalidQuery(response, "Certification details do not support query parameters.");
      return;
    }
    if (!isValidMongoId(id)) {
      invalidQuery(response, "Certification ID is invalid.");
      return;
    }

    const certification = await CertificationModel.findById(id)
      .select(publicCertificationFields)
      .lean();
    if (!certification) {
      notFound(response, "Certification not found.");
      return;
    }

    response.status(200).json({
      success: true,
      data: { certification },
    });
  }

  async function getLatestCertifications(request, response) {
    if (!hasOnlyQueryParameters(request.query, ["limit"])) {
      invalidQuery(
        response,
        "Unsupported latest certifications query parameter.",
      );
      return;
    }

    const limit = parsePositiveInteger(
      request.query.limit,
      latestDefaultLimit,
      maxPageSize,
    );
    if (limit === null) {
      invalidQuery(
        response,
        `Limit must be an integer between 1 and ${maxPageSize}.`,
      );
      return;
    }

    const certifications = await CertificationModel.find({})
      .select(publicCertificationFields)
      .sort({ issueDate: -1, _id: -1 })
      .limit(limit)
      .lean();

    response.status(200).json({
      success: true,
      data: { certifications },
    });
  }

  async function getFeaturedCertifications(_request, response) {
    const certifications = await CertificationModel.find({ featured: true })
      .select(publicCertificationFields)
      .sort({ issueDate: -1, _id: -1 })
      .lean();

    response.status(200).json({
      success: true,
      data: { certifications },
    });
  }

  return {
    getCertifications,
    getCertificationById,
    getLatestCertifications,
    getFeaturedCertifications,
  };
}
