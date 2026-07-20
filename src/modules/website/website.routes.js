import { Router } from 'express';
import website_ctrl from './website.ctrl.js';

const router = Router();

router.get(`/login`, website_ctrl.auth.login);

router.use((req, res, next) => {
    res.locals.layout = 'layouts/public/main'; 
    next();
});

router.get(`/`, website_ctrl.home);

//================================
// Rutas de congregación
//================================
import  congregations_web_routes from "../congregations/congregations.web.routes.js";
router.use(`/congregation`, congregations_web_routes);

//================================
// Rutas de personas
//================================
import  persons_routes from "../persons/persons.web.routes.js";
router.use(`/persons`, persons_routes);

//================================
// Rutas de informes
//================================
import reports_routes from '../reports/reports.web.routes.js';
router.use(`/reports`, reports_routes);

export default router;