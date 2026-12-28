import { Router } from "express";
import { createSkillController } from "../controllers/skillController.js";
import Skill from "../models/Skill.js";

export function createSkillRouter(SkillModel = Skill) {
  const router = Router();
  const { getSkills, getSkillCategories, getSkillById } =
    createSkillController(SkillModel);

  router.get("/skills", getSkills);
  router.get("/skills/categories", getSkillCategories);
  router.get("/skills/:id", getSkillById);

  return router;
}

export default createSkillRouter();
