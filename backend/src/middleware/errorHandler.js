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

  console.error(`Request failed: ${error.name || "Error"}`);
  response
    .status(500)
    .json({ success: false, message: "Internal server error." });
}

export default errorHandler;
