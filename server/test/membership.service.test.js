import test from 'node:test';
import assert from 'node:assert/strict';
import { changeMemberRole } from '../src/services/membership.service.js';

function makePrisma({ actorRole = 'OWNER', target = { id: 'membership-2', userId: 'user-2', role: 'MEMBER' }, ownerCount = 2 } = {}) {
  const calls = [];
  const tx = {
    membership: {
      findUnique: async (args) => { calls.push(['actor', args]); return actorRole ? { role: actorRole } : null; },
      findFirst: async (args) => { calls.push(['target', args]); return target; },
      count: async (args) => { calls.push(['count', args]); return ownerCount; },
      update: async (args) => {
        calls.push(['update', args]);
        return { id: 'membership-2', userId: 'user-2', organizationId: 'org-1', role: args.data.role };
      }
    }
  };
  return {
    calls,
    $transaction: async (callback, options) => { calls.push(['transaction', options]); return callback(tx); }
  };
}

test('owner can change a member role', async () => {
  const prisma = makePrisma();
  const result = await changeMemberRole({ prisma, actorId: 'owner-1', organizationId: 'org-1', memberId: 'membership-2', role: 'ADMIN' });
  assert.equal(result.role, 'ADMIN');
  assert.equal(prisma.calls.some(([name]) => name === 'update'), true);
});

test('non-owner cannot change roles', async () => {
  const prisma = makePrisma({ actorRole: 'ADMIN' });
  await assert.rejects(changeMemberRole({ prisma, actorId: 'user-1', organizationId: 'org-1', memberId: 'membership-2', role: 'ADMIN' }), { statusCode: 403 });
  assert.equal(prisma.calls.some(([name]) => name === 'update'), false);
});

test('user who is not a member of the requested organization is forbidden', async () => {
  const prisma = makePrisma({ actorRole: null });
  await assert.rejects(changeMemberRole({ prisma, actorId: 'outsider', organizationId: 'org-1', memberId: 'membership-2', role: 'ADMIN' }), { statusCode: 403 });
  assert.equal(prisma.calls.some(([name]) => name === 'update'), false);
  assert.equal(prisma.calls.some(([name]) => name === 'target'), false);
});

test('missing target membership returns not found', async () => {
  const prisma = makePrisma({ target: null });
  await assert.rejects(changeMemberRole({ prisma, actorId: 'owner-1', organizationId: 'org-1', memberId: 'missing', role: 'ADMIN' }), { statusCode: 404 });
});

test('final owner cannot be demoted', async () => {
  const prisma = makePrisma({ target: { id: 'membership-2', userId: 'owner-2', role: 'OWNER' }, ownerCount: 1 });
  await assert.rejects(changeMemberRole({ prisma, actorId: 'owner-1', organizationId: 'org-1', memberId: 'membership-2', role: 'MEMBER' }), { statusCode: 409 });
  assert.equal(prisma.calls.some(([name]) => name === 'update'), false);
});

test('invalid role is rejected before database access', async () => {
  const prisma = makePrisma();
  await assert.rejects(changeMemberRole({ prisma, actorId: 'owner-1', organizationId: 'org-1', memberId: 'membership-2', role: 'SUPERADMIN' }), { statusCode: 400 });
  assert.equal(prisma.calls.length, 0);
});

test('membership reads are organization-scoped and transaction is serializable', async () => {
  const prisma = makePrisma();
  await changeMemberRole({ prisma, actorId: 'owner-1', organizationId: 'org-1', memberId: 'membership-2', role: 'MEMBER' });
  const actorQuery = prisma.calls.find(([name]) => name === 'actor')[1];
  const targetQuery = prisma.calls.find(([name]) => name === 'target')[1];
  assert.equal(actorQuery.where.userId_organizationId.organizationId, 'org-1');
  assert.equal(targetQuery.where.organizationId, 'org-1');
  assert.equal(prisma.calls[0][1].isolationLevel, 'Serializable');
});
