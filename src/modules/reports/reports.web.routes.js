import { Router } from 'express';
import reports_web_ctrl from './reports.web.ctrl.js';
import permissionsMiddleware from '../../core/middlewares/permissions_verification.js';

const router = Router();

router.get(`/group`, 
    permissionsMiddleware.check(
        [
            `reports:group:read`,
            `reports:group:all`
        ]
    ),
    reports_web_ctrl.group_report
);

export default router;