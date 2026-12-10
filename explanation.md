# Issue #27: Change Organization Member Role

An organization owner can change a member's role inside the same organization.

## Authentication and validation
- The route uses the shared `requireAuth` middleware from current `main`.
- Authentication identifies the user; the controller passes only `req.user.id` as the actor ID.
- The shared `validateRequest` middleware validates organization ID, membership ID, and role using Zod schemas.
- This feature does not copy JWT verification or create another authentication middleware.

## Authorization and tenant safety
- The service checks that the actor is an OWNER in the requested organization.
- The target lookup uses both membership ID and organization ID.
- Only OWNER, ADMIN, and MEMBER are accepted.
- The final organization owner cannot be demoted.
- Checks and updates run in a serializable Prisma transaction. A concurrent transaction conflict returns HTTP 409.

## API
`PATCH /api/organizations/:organizationId/members/:memberId/role`

Request body:
```json
{ "role": "ADMIN" }
```

The route is mounted under both `/api/organizations` and `/api/v1/organizations`.

## Tests
Run `npm test` from the `server` directory. Tests cover owner and non-owner behavior, non-members, cross-organization targets, invalid roles, final-owner protection, concurrent final-owner demotion conflicts, and an HTTP integration request proving an authenticated non-member receives HTTP 403 without an update.

## Shared authentication
The shared JWT middleware and account lifecycle behavior come from current `main`. The login-token issuing flow is outside this change, so the real login token shape must be verified when that flow is available.
