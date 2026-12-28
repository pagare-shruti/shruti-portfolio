function notFound(_request, response) {
  response.status(404).json({ message: "Route not found." });
}

export default notFound;
