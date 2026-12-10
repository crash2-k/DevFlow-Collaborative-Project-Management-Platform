# Issue #27: Change Organization Member Role

## What this feature does
An organization owner can change the role of a person who belongs to that same organization. For example, an owner can change a member from `MEMBER` to `ADMIN`.

## Authentication and authorization
The route uses the repository's shared middleware from `server/src/middleware/require-auth.js`. It verifies the shared HS256 JWT contract, requires a non-empty `sub` user ID and an `exp` expiration claim, checks the signing secret, reloads the user from the database, and attaches the canonical `req.user` object.

The feature uses only `req.user.id` as the actor identity. Authentication does not grant access to an organization. The membership service independently checks that this user is an `OWNER` in the organization named in the request.

## Safety checks
- The caller's membership is checked using both the user ID and requested organization ID.
- A user who is not a member, or is not an owner, receives HTTP 403.
- The target membership lookup is scoped by both membership ID and organization ID.
- Only `OWNER`, `ADMIN`, and `MEMBER` are accepted.
- The final owner cannot be demoted.
- Checks and updates run in a serializable Prisma transaction.

## API endpoint
`PATCH /api/organizations/:organizationId/members/:memberId/role`

Example request body:
```json
{ "role": "ADMIN" }
```

## Tests
Run the server tests from the `server` directory:
```bash
npm test
```

The service tests cover role validation, owner authorization, non-membership, organization scoping, final-owner protection, and transaction isolation. The HTTP integration test sends an authenticated non-member request through the shared authentication middleware, Express route, controller, and membership service, and verifies that it receives 403 without updating the target membership.

## Shared authentication
This feature imports the single shared `requireAuth` middleware already present on current `main`; it does not add a second authentication implementation. The actual login-token contract is owned by the shared authentication work.
