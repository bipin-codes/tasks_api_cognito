import Joi from "joi";
import { TaskStatus } from "../types";

const TASK_STATUSES: TaskStatus[] = ["pending", "in-progress", "completed"];

export const createTaskSchema = Joi.object({
  title: Joi.string().trim().max(200).required(),
  description: Joi.string().trim().max(1000).optional(),
  status: Joi.string()
    .valid(...TASK_STATUSES)
    .optional(),
});

export const paginationSchema = Joi.object({
  limit: Joi.number().integer().min(1).max(100).default(20),
  nextToken: Joi.string().optional(),
});

export const getByIdSchema = Joi.object({
  id: Joi.string().guid({ version: "uuidv4" }).required(),
});

export const deleteTaskSchema = Joi.object({
  id: Joi.string().guid({ version: "uuidv4" }).required(),
});

export const updateTaskSchema = Joi.object({
  id: Joi.string().guid({ version: "uuidv4" }).required(),
  title: Joi.string().trim().max(200),
  description: Joi.string().trim().max(1000),
  status: Joi.string().valid(...TASK_STATUSES),
});
