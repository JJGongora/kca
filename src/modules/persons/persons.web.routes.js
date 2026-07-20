import { Router } from 'express';
import persons_ctrl from "./persons.ctrl.js";
import permissionsMiddleware from '../../core/middlewares/permissions_verification.js';
import personsServices from './persons.service.js';

const router = Router();

router.get(`/`, permissionsMiddleware.check(`persons:read`), persons_ctrl.web.get_all);
router.get(`/me`,
    permissionsMiddleware.check(
        `persons:read`,
        async(req, res) => {
            const db_result = await personsServices.get.all({id: res?.locals?.user_session?.person_id });
            return db_result?.rows?.[0];
        }
    ),
    persons_ctrl.web.get_specific
);
router.get(`/:id`,
    permissionsMiddleware.check(
        `persons:read`,
        async(req) => {
            const db_result = await personsServices.get.all({id: req?.params?.id });
            return db_result?.rows?.[0];
        }
    ),
    persons_ctrl.web.get_specific
);

export default router;