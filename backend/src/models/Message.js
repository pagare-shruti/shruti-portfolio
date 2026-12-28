import mongoose from "mongoose";

const { Schema } = mongoose;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const messageSchema = new Schema(
  {
    senderName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: emailPattern,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 200,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 10000,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true, collection: "messages" },
);

messageSchema.index({ isRead: 1, submittedAt: -1, _id: -1 });
messageSchema.index({ submittedAt: -1, _id: -1 });

const Message = mongoose.models.Message || mongoose.model("Message", messageSchema);

export default Message;
