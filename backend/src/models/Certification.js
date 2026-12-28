import mongoose from "mongoose";

const { Schema } = mongoose;

function isHttpsUrl(value) {
  if (!value) {
    return true;
  }

  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function isHttpsUrlOrLocalPath(value) {
  return (
    !value ||
    (value.startsWith("/") && !value.startsWith("//")) ||
    isHttpsUrl(value)
  );
}

const certificationSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 200,
    },
    issuingOrganization: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 200,
    },
    issueDate: {
      type: Date,
      required: true,
    },
    credentialUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
      validate: {
        validator: isHttpsUrl,
        message: "Credential URL must use HTTPS.",
      },
    },
    certificateImage: {
      type: String,
      trim: true,
      maxlength: 2048,
      validate: {
        validator: isHttpsUrlOrLocalPath,
        message:
          "Certificate image must be an HTTPS URL or an app-owned path.",
      },
    },
  },
  { timestamps: true, collection: "certifications" },
);

certificationSchema.index(
  { name: 1, issuingOrganization: 1, issueDate: 1 },
  { unique: true },
);
certificationSchema.index({ issueDate: -1 });

const Certification =
  mongoose.models.Certification ||
  mongoose.model("Certification", certificationSchema);

export default Certification;
