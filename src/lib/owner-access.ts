export function isOwnerIdentity(identity: { sub?: unknown; role?: unknown }, ownerUserId = process.env.OWNER_USER_ID) {
  return Boolean(ownerUserId && identity.sub === ownerUserId && identity.role === "ADMIN");
}