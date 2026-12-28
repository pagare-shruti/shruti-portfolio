import mongoose from "mongoose";

const { Schema } = mongoose;

function isValidYear(value) {
  const currentYear = new Date().getFullYear();
  return Number.isInteger(value) && value >= 1900 && value <= currentYear;
}

const educationSchema = new Schema(
  {
    institution: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 200,
    },
    degree: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 160,
    },
    fieldOfStudy: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 160,
    },
    startYear: {
      type: Number,
      required: true,
      validate: {
        validator: isValidYear,
        message: "Start year must be a valid year no later than the current year.",
      },
    },
    endYear: {
      type: Number,
      required: function endYearRequired() {
        return !this.isCurrent;
      },
      validate: {
        validator(value) {
          if (this.isCurrent) {
            return value == null;
          }

          return (
            isValidYear(value) &&
            Number.isInteger(this.startYear) &&
            value >= this.startYear
          );
        },
        message:
          "End year must be valid, no earlier than the start year, and omitted for current education.",
      },
    },
    isCurrent: {
      type: Boolean,
      default: false,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
  },
  { timestamps: true, collection: "education" },
);

educationSchema.index(
  { institution: 1, degree: 1, fieldOfStudy: 1, startYear: 1 },
  { unique: true },
);
educationSchema.index({ startYear: -1 });

const Education =
  mongoose.models.Education || mongoose.model("Education", educationSchema);

export default Education;
