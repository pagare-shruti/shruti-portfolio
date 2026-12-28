function errorHandler(error, _request, response, next) {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (error.message === "CORS origin not allowed.") {
    response
      .status(403)
      .json({ success: false, message: "Origin is not allowed by CORS." });
    return;
  }

  if (error.type === "entity.parse.failed" && error.status === 400) {
    response
      .status(400)
      .json({ success: false, message: "Request body must be valid JSON." });
    return;
  }

  if (error.type === "entity.too.large" && error.status === 413) {
    response
      .status(413)
      .json({ success: false, message: "Request body is too large." });
    return;
  }

  console.error("Request failed.");
  response
    .status(500)
    .json({ success: false, message: "Internal server error." });
}

export default errorHandler;
