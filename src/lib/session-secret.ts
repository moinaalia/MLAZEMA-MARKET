export function isSessionSecretConfigured(value = process.env.SESSION_SECRET) {
  return Boolean(value && value.length >= 32 && !value.includes("replace-with-"));
}