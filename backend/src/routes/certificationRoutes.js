import { Router } from "express";
import { createCertificationController } from "../controllers/certificationController.js";
import Certification from "../models/Certification.js";
import { notFound } from "../utils/publicApi.js";

export function createCertificationRouter(CertificationModel = Certification) {
  const router = Router();
  const {
    getCertifications,
    getCertificationById,
    getLatestCertifications,
    getFeaturedCertifications,
  } = createCertificationController(CertificationModel);

  router.get("/certifications", getCertifications);
  router.get("/certifications/latest", getLatestCertifications);
  if (CertificationModel.schema.path("featured")) {
    router.get("/certifications/featured", getFeaturedCertifications);
  } else {
    router.get("/certifications/featured", (_request, response) => {
      notFound(response, "Featured certifications are not supported.");
    });
  }
  router.get("/certifications/:id", getCertificationById);

  return router;
}

export default createCertificationRouter();
