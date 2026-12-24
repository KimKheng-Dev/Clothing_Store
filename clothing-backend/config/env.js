const REQUIRED_VARIABLES = ["DB_HOST", "DB_USER", "DB_NAME", "JWT_SECRET"];

/** Stops startup with a clear message instead of failing later, on the first login. */
export const assertRequiredEnv = (env = process.env) => {
  const missing = REQUIRED_VARIABLES.filter((name) => !env[name]);
  // An empty password is allowed: some local MySQL users have none.
  if (env.DB_PASSWORD === undefined) missing.push("DB_PASSWORD");
  if (missing.length > 0) {
    throw new Error(`Missing settings in clothing-backend/.env: ${missing.join(", ")}`);
  }
};
