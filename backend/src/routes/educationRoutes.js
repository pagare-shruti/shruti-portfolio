import { Router } from "express";
import { createEducationController } from "../controllers/educationController.js";
import Education from "../models/Education.js";

export function createEducationRouter(EducationModel = Education) {
  const router = Router();
  const { getEducation, getEducationById } =
    createEducationController(EducationModel);

  router.get("/education", getEducation);
  router.get("/education/:id", getEducationById);

  return router;
}

export default createEducationRouter();
