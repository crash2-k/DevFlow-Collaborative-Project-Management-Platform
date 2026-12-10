import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import jwt from 'jsonwebtoken';
import { createRequireAuth } from '../src/middleware/require-auth.js';
import { createUpdateMemberRole } from '../src/controllers/membership.controller.js';
import { createOrganizationRouter } from '../src/routes/organization.routes.js';

const secret = 'integration-test-secret-with-at-least-32-characters';

test('authenticated user outside the organization cannot change a member role', async (t) => {
  let updateCalled = false;
  const authDb = {
    user: {
      findUnique: async ({ where }) => where.id === 'outsider'
        ? { id: 'outsider', name: 'Outside User', email: 'outside@example.test', isActive: true }
        : null
    }
  };
  const membershipDb = {
    $transaction: async (callback) => callback({
      membership: {
        findUnique: async () => null,
        findFirst: async () => ({ id: 'membership-2', userId: 'member-2', role: 'MEMBER' }),
        count: async () => 1,
        update: async () => { updateCalled = true; }
      }
    })
  };

  const app = express();
  app.use(express.json());
  app.use('/api/organizations', createOrganizationRouter({
    auth: createRequireAuth({ db: authDb, getSecret: () => secret }),
    handler: createUpdateMemberRole({ db: membershipDb })
  }));
  app.use((error, _req, res, _next) => {
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  });

  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));

  const token = jwt.sign({}, secret, {
    algorithm: 'HS256',
    subject: 'outsider',
    expiresIn: '5m'
  });
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/organizations/org-1/members/membership-2/role`, {
    method: 'PATCH',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json'
    },
    body: JSON.stringify({ role: 'ADMIN' })
  });
  const body = await response.json();

  assert.equal(response.status, 403);
  assert.match(body.message, /only an organization owner/i);
  assert.equal(updateCalled, false);
});
