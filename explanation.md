# Issue #27: Change Organization Member Role

An organization owner can change another member's role within the same organization.

## Authentication and authorization
The route imports the shared `requireAuth` middleware from current `main`. It uses only `req.user.id` as the authenticated actor ID. The feature does not copy or implement JWT verification.

Authentication establishes identity only. The membership service checks that the actor is an `OWNER` in the requested organization before looking up or changing the target membership.

## Safety checks
- Actor membership is checked by user ID and organization ID.
- Non-members and non-owners receive HTTP 403.
- The target membership lookup is scoped by membership ID and organization ID.
- Only `OWNER`, `ADMIN`, and `MEMBER` are accepted.
- The final organization owner cannot be demoted.
- Checks and updates use a serializable Prisma transaction.

## API
`PATCH /api/organizations/:organizationId/members/:memberId/role`

Request body:
```json
{ "role": "ADMIN" }
```

## Tests
Run `npm test` from the `server` directory. The service tests cover role validation, membership/owner authorization, organization scoping, final-owner protection, and transaction isolation. The HTTP integration test sends an authenticated non-member request through shared authentication, the Express route, controller, and service; it verifies HTTP 403 and confirms no update occurs.

## Shared authentication
The shared JWT middleware and account lifecycle schema are supplied by current `main` (PR #128 and the account lifecycle migration). This feature consumes the shared middleware without duplicating it.