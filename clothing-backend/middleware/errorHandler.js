import { UniqueConstraintError } from "sequelize";

export const notFound = (req, res) => {
  res.status(404).json({ message: "Not found" });
};

// Express recognises error handlers by their four parameters, so `next` must stay.
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "The request body is not valid JSON" });
  }
  if (err instanceof UniqueConstraintError) {
    return res.status(409).json({ message: "A record with these details already exists" });
  }
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ message: err.message });
  }
  console.error(`${req.method} ${req.path} failed:`, err);
  return res.status(500).json({ message: "Something went wrong. Please try again later." });
};
