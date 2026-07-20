import { Router } from 'express';
import persons_ctrl from './persons.ctrl.js';
import permissionsMiddleware from '../../core/middlewares/permissions_verification.js';
import personsServices from './persons.service.js';
const router = Router();

router.get(`/pdf/list`, persons_ctrl.api.pdf.get_all);
router.post(`/update`,
    permissionsMiddleware.check(
        [`persons:update`, `persons:update:spiritual`],
        async(req, res) => {
            const db_result = await personsServices.get.all({id: req?.body?.id || res?.locals?.user_session?.person_id });
            return db_result?.rows?.[0];
        }
    ),
    persons_ctrl.api.person.post
);

export default router;