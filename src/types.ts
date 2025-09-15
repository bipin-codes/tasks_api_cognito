export type TaskStatus = "pending" | "in-progress" | "completed";

export interface Task {
  userId: string;
  taskId: string;
  title: string;
  description?: string;
  status: TaskStatus;
  createdAt: string;
}

export type TaskUpdateInput = Partial<
  Pick<Task, "title" | "description" | "status">
>;

export type TaskCreateInput = Pick<Task, "title" | "description" | "status">;

export type TaskOutput = Omit<Task, "userId">;
