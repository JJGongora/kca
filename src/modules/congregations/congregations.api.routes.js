import { Router } from 'express';
import congregations_ctrl from './congregations.ctrl.js';
import permissionsMiddleware from '../../core/middlewares/permissions_verification.js';
const router = Router();

router.get(`/list`,
    permissionsMiddleware.check(`congregations:read:all`),
    congregations_ctrl.api.list
);
router.post(`/switch`,
    permissionsMiddleware.check(`congregations:switch`),
    congregations_ctrl.api.switch
);

export default router;