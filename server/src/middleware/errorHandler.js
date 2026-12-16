const errorHandler = (error, _req, res, _next) => {
  const status = Number.isInteger(error.status) ? error.status : 500;

  if (status >= 500) {
    const code = typeof error.code === "string" ? error.code : "UNKNOWN";
    console.error(`[api] Request failed (code: ${code})`);
  }

  const message =
    status === 400
      ? "Invalid request body."
      : status === 413
        ? "Request body is too large."
        : "Unable to process request.";

  return res.status(status).json({
    success: false,
    data: null,
    message,
    error: { message },
  });
};

export default errorHandler;
