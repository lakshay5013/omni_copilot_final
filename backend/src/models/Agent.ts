import { Schema, model } from "mongoose";

const agentSchema = new Schema(
  {
    agentId: { type: String, required: true, unique: true },
    enabled: { type: Boolean, default: true },
    config: { type: Schema.Types.Mixed }
  },
  { timestamps: true }
);

export const AgentModel = model("Agent", agentSchema);
