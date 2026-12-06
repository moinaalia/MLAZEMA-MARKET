# Project instructions

- Use Next.js App Router, TypeScript and Tailwind CSS.
- Never grant admin access based only on a hidden button or UI state.
- Verify authorization in middleware and every admin API route.
- Validate all API input with Zod.
- Use Prisma parameterized queries, bcrypt password hashing, secure HttpOnly cookies and environment secrets.
- Keep real SMS and payment integrations disconnected until provider credentials are verified.
- Do not create invented products, prices or completed payment states.
