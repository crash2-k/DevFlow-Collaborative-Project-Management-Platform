import { prisma } from '../config/database.js';
import { changeMemberRole } from '../services/membership.service.js';

export function createUpdateMemberRole({ db = prisma } = {}) {
  return async function updateMemberRole(req, res, next) {
    try {
      const { organizationId, memberId } = req.params;
      const { role } = req.body || {};
      const membership = await changeMemberRole({
        prisma: db,
        actorId: req.user.id,
        organizationId,
        memberId,
        role
      });
      return res.status(200).json({
        success: true,
        message: 'Organization member role updated',
        data: { membership }
      });
    } catch (error) {
      return next(error);
    }
  };
}

export const updateMemberRole = createUpdateMemberRole();
