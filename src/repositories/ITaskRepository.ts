import { Task, TaskOutput } from "../types";

export interface ITaskRepository {
  create(userId: string, task: Task): Promise<TaskOutput>;
  getAll(userId: string): Promise<{ items: TaskOutput[]; nextToken?: string }>;
  getById(userId: string, taskId: string): Promise<TaskOutput | null>;
  deleteById(userId: string, taskId: string): Promise<boolean>;
}
