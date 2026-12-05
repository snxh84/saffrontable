/** Standard response envelope helpers (see docs/API.md). */
export const sendSuccess = (res, data = null, message = '', meta, status = 200) => {
  const body = { success: true };
  if (message) body.message = message;
  if (data !== null && data !== undefined) body.data = data;
  if (meta) body.meta = meta;
  return res.status(status).json(body);
};

export const sendError = (res, status, message, errors) => {
  const body = { success: false, message };
  if (errors) body.errors = errors;
  return res.status(status).json(body);
};
