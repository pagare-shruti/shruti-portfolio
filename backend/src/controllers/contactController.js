import { hasOnlyQueryParameters } from "../utils/publicApi.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\+?[0-9][0-9\s().-]{5,30}$/;
const publicContactVariables = [
  "PUBLIC_CONTACT_EMAIL",
  "PUBLIC_CONTACT_PHONE",
  "PUBLIC_CONTACT_GITHUB_URL",
  "PUBLIC_CONTACT_LINKEDIN_URL",
];

function isHttpsProfileUrl(value, domains) {
  if (value.length > 2048) {
    return false;
  }

  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      domains.includes(url.hostname.toLowerCase()) &&
      url.pathname.length > 1 &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function getPublicContact(config = process.env) {
  const configuredValues = publicContactVariables.map((key) => config[key]);
  if (
    configuredValues.some(
      (value) => typeof value !== "string" || value.length > 2048,
    )
  ) {
    return null;
  }

  const [email, phone, githubUrl, linkedinUrl] = configuredValues.map((value) =>
    value.trim(),
  );
  const validPhone =
    phone.length <= 32 &&
    phonePattern.test(phone) &&
    (phone.match(/\d/g) || []).length >= 7;

  if (
    !emailPattern.test(email) ||
    email.length > 254 ||
    configuredValues[0].length > 254 ||
    !validPhone ||
    !isHttpsProfileUrl(githubUrl, ["github.com", "www.github.com"]) ||
    !isHttpsProfileUrl(linkedinUrl, ["linkedin.com", "www.linkedin.com"])
  ) {
    return null;
  }

  return {
    email,
    phone,
    githubUrl,
    linkedinUrl,
  };
}

export function createContactController(config = process.env) {
  return function getContact(request, response) {
    if (!hasOnlyQueryParameters(request.query, [])) {
      response.status(400).json({
        success: false,
        message: "Contact information does not support query parameters.",
      });
      return;
    }

    const contact = getPublicContact(config);
    if (!contact) {
      response.status(503).json({
        success: false,
        message: "Public contact information is not configured correctly.",
      });
      return;
    }

    response.status(200).json({ success: true, data: { contact } });
  };
}

export { getPublicContact };
