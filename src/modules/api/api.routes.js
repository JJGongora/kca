import { Router } from 'express';
const router = Router();

// ======================================
//      Rutas de Autenticación
// ======================================
import auth_routes from "../auth/auth.routes.js";
router.use(`/auth`, auth_routes);

// ======================================
//      Rutas de Personas
// ======================================
import person_routes from "../persons/persons.api.routes.js";
router.use(`/persons`, person_routes);

// ======================================
//      Rutas de informes
// ======================================
import report_routes from "../reports/reports.api.routes.js";
router.use(`/reports`, report_routes);

import congregation_routes from "../congregations/congregations.api.routes.js";
router.use(`/congregations`, congregation_routes);

export default router;