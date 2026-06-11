// Runs a Zod schema against req[source]; on success assigns the parsed result
// back to req[source], otherwise forwards the (Zod) error to next().
export const validate =
  (schema, source = 'body') =>
  (req, res, next) => {
    try {
      const parsed = schema.parse(req[source]);
      req[source] = parsed;
      return next();
    } catch (err) {
      return next(err);
    }
  };
