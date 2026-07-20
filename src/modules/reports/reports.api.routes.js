import { Router } from 'express';
import permissionsMiddleware from "../../core/middlewares/permissions_verification.js";
import reports_api_ctrl from './reports.api.ctrl.js';

const router = Router();

router.post(`/group`, permissionsMiddleware.check(`reports:group:write`), reports_api_ctrl.post.group);

export default router;