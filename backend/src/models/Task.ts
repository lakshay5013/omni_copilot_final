import { Schema, model } from "mongoose";

const taskSchema = new Schema(
  {
    title: { type: String, required: true },
    status: { type: String, enum: ["pending", "running", "done"], default: "pending" },
    payload: { type: Schema.Types.Mixed }
  },
  { timestamps: true }
);

export const TaskModel = model("Task", taskSchema);
