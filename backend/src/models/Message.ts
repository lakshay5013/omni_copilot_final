import { Schema, model } from "mongoose";

const messageSchema = new Schema(
  {
    role: { type: String, enum: ["user", "agent"], required: true },
    text: { type: String, required: true },
    agentId: { type: String }
  },
  { timestamps: true }
);

export const MessageModel = model("Message", messageSchema);
