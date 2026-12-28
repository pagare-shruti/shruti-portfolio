export function invalidQuery(response, message) {
  response.status(400).json({ success: false, message });
}

export function notFound(response, message) {
  response.status(404).json({ success: false, message });
}

export function hasOnlyQueryParameters(query, allowedParameters) {
  return Object.keys(query).every((key) => allowedParameters.includes(key));
}

export function parsePositiveInteger(
  value,
  defaultValue,
  maximum = Number.MAX_SAFE_INTEGER,
) {
  if (value === undefined) {
    return defaultValue;
  }

  if (
    typeof value !== "string" ||
    !/^[1-9]\d*$/.test(value) ||
    !Number.isSafeInteger(Number(value)) ||
    Number(value) > maximum
  ) {
    return null;
  }

  return Number(value);
}

export function isValidMongoId(value) {
  return typeof value === "string" && /^[0-9a-fA-F]{24}$/.test(value);
}
