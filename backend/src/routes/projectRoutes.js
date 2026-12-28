import { Router } from "express";
import { createProjectController } from "../controllers/projectController.js";
import Project from "../models/Project.js";

export function createProjectRouter(ProjectModel = Project) {
  const router = Router();
  const { getProjects, getProjectBySlug } =
    createProjectController(ProjectModel);

  router.get("/projects", getProjects);
  router.get("/projects/:slug", getProjectBySlug);

  return router;
}

export default createProjectRouter();
