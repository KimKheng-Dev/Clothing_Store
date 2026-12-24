import { HttpError } from "../utils/httpError.js";

/** Checks the request body and replaces it with the cleaned result; unknown fields are dropped. */
const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) throw new HttpError(400, result.error.issues[0].message);
  req.body = result.data;
  next();
};

export default validateBody;
