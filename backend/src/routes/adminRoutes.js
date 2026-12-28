import { Router } from "express";
import { createAdminAuthController } from "../controllers/adminAuthController.js";
import { createLoginRateLimiter } from "../middleware/loginRateLimiter.js";

export function createAdminRouter(options = {}) {
  const router = Router();
  const {
    login,
    logout,
    requireAdmin,
  } = createAdminAuthController(options);
  const loginRateLimiter =
    options.loginRateLimiter || createLoginRateLimiter();

  router.post("/admin/login", loginRateLimiter, login);
  router.post("/admin/logout", requireAdmin, logout);

  return { router, requireAdmin };
}

const adminApi = createAdminRouter();
export const requireAdmin = adminApi.requireAdmin;
export default adminApi.router;
