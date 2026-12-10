import { Router } from 'express';
import { requireAuth } from '../middleware/require-auth.js';
import { updateMemberRole } from '../controllers/membership.controller.js';

export function createOrganizationRouter({
  auth = requireAuth,
  handler = updateMemberRole
} = {}) {
  const router = Router();
  router.patch('/:organizationId/members/:memberId/role', auth, handler);
  return router;
}

export default createOrganizationRouter();
