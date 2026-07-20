import { Router } from 'express';

const router = Router();

// ======================================
//  Rutas API
// ======================================
import api_routes from "../modules/api/api.routes.js";
router.use(`/api`, api_routes);

// ======================================
//  Rutas del sistema administrativo
// ======================================
import admin_routes from "../modules/admin/admin.routes.js";
router.use(`/admin`, admin_routes);

// ======================================
//  Rutas principales del sitio público
// ======================================
import website_routes from "../modules/website/website.routes.js";
router.use(`/`, website_routes);

// =========================
//      Rutas de webhooks
// =========================
import webhooks_routes from "../modules/webhooks/webhooks.routes.js";
router.use('/webhooks', webhooks_routes);

export default router;