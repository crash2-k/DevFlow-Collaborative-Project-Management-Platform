import { Router } from 'express';
import { requireAuth } from '../middleware/require-auth.js';
import { validateRequest } from '../middleware/validate-request.js';
import { updateMemberRole } from '../controllers/membership.controller.js';
import {
  memberRoleParamsSchema,
  updateMemberRoleBodySchema,
} from '../schemas/membership.schema.js';

export function createOrganizationRouter({
  auth = requireAuth,
  validate = validateRequest,
  handler = updateMemberRole,
} = {}) {
  const router = Router();
  router.patch(
    '/:organizationId/members/:memberId/role',
    auth,
    validate({ params: memberRoleParamsSchema, body: updateMemberRoleBodySchema }),
    handler,
  );
  return router;
}

export default createOrganizationRouter();
