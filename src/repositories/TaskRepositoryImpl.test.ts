import { describe, it, expect, vi, beforeEach } from "vitest";
import { ValidationError } from "../exceptions/ValidationError";

const PutCommandMock = vi.hoisted(() => vi.fn());
const GetCommandMock = vi.hoisted(() => vi.fn());
const QueryCommandMock = vi.hoisted(() => vi.fn());
const DeleteCommandMock = vi.hoisted(() => vi.fn());
const UpdateCommandMock = vi.hoisted(() => vi.fn());

const sendMock = vi.hoisted(() => {
  return vi.fn();
});

vi.mock("@aws-sdk/lib-dynamodb", () => ({
  DynamoDBDocumentClient: {
    from: vi.fn(() => ({ send: sendMock })),
  },
  PutCommand: PutCommandMock,
  GetCommand: GetCommandMock,
  QueryCommand: QueryCommandMock,
  DeleteCommand: DeleteCommandMock,
  UpdateCommand: UpdateCommandMock,
}));

import { TaskRepositoryImpl } from "./TaskRepositoryImpl";
import type { Task, TaskCreateInput, TaskUpdateInput } from "../types";
import { NotFoundError } from "../exceptions/NotFoundError";

const repo = new TaskRepositoryImpl();

const userId = "user-123";
const taskId = "task-abc";
const baseTask: Task = {
  userId,
  taskId,
  title: "Test Task",
  description: "Test Desc",
  status: "pending",
  createdAt: "2024-06-01T10:00:00Z",
};

beforeEach(() => {
  sendMock.mockReset();
  PutCommandMock.mockClear();
  GetCommandMock.mockClear();
  QueryCommandMock.mockClear();
  DeleteCommandMock.mockClear();
  UpdateCommandMock.mockClear();
});

describe("TaskRepositoryImpl.getAll", () => {
  it("returns items & nextToken when LastEvaluatedKey present", async () => {
    sendMock.mockResolvedValueOnce({
      Items: [baseTask],
      LastEvaluatedKey: { userId, taskId: "next-one" },
    });
    const result = await repo.getAll(userId, { limit: 1 });

    expect(QueryCommandMock).toHaveBeenCalledTimes(1);
    const queryArgs = QueryCommandMock.mock.calls[0][0];
    expect(queryArgs.TableName).toBe("mock-table");
    expect(queryArgs.KeyConditionExpression).toBe("userId = :uid");
    expect(queryArgs.ExpressionAttributeValues[":uid"]).toBe(userId);
    expect(queryArgs.ProjectionExpression).toContain("#status");
    expect(queryArgs.ExpressionAttributeNames).toEqual({ "#status": "status" });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].taskId).toBe(taskId);
    expect(result.nextToken).toBeDefined();

    const decoded = JSON.parse(
      Buffer.from(result.nextToken as string, "base64").toString("utf-8")
    );
    expect(decoded).toMatchObject({ userId, taskId: "next-one" });
  });

  it("returns empty list without nextToken when no items", async () => {
    sendMock.mockResolvedValueOnce({ Items: [] });
    const result = await repo.getAll(userId, { limit: 5 });
    expect(result.items).toEqual([]);
    expect(result.nextToken).toBeUndefined();
  });

  it("throws ValidationError for invalid nextToken", async () => {
    await expect(
      repo.getAll(userId, { nextToken: "not-base64" })
    ).rejects.toThrow(ValidationError);
  });

  it("uses provided limit", async () => {
    sendMock.mockResolvedValueOnce({ Items: [baseTask] });
    await repo.getAll(userId, { limit: 42 });
    const queryArgs = QueryCommandMock.mock.calls[0][0];
    expect(queryArgs.Limit).toBe(42);
  });
});

describe("TaskRepositoryImpl.create", () => {
  it("creates task and omits userId in return", async () => {
    sendMock.mockResolvedValueOnce({});
    const input: TaskCreateInput = {
      title: "New Task",
      description: "New Desc",
      status: "pending",
    };
    const result = await repo.create(userId, input);

    expect(PutCommandMock).toHaveBeenCalledTimes(1);
    const putArgs = PutCommandMock.mock.calls[0][0];
    expect(putArgs.TableName).toBe("mock-table");
    expect(putArgs.Item.userId).toBe(userId);
    expect(result).not.toHaveProperty("userId");
    expect(result.title).toBe("New Task");
    expect(result.taskId).toBeDefined();
    expect(result.createdAt).toBeDefined();
  });
});

describe("TaskRepositoryImpl.getById", () => {
  it("returns task (without userId) when found", async () => {
    sendMock.mockResolvedValueOnce({ Item: baseTask });
    const result = await repo.getById(userId, taskId);

    expect(GetCommandMock).toHaveBeenCalledWith({
      TableName: "mock-table",
      Key: { userId, taskId },
    });
    expect(result?.taskId).toBe(taskId);
    expect(result).not.toHaveProperty("userId");
  });

  it("throws NotFoundError when not found", async () => {
    sendMock.mockResolvedValueOnce({ Item: undefined });
    await expect(repo.getById(userId, taskId)).rejects.toBeInstanceOf(
      NotFoundError
    );
  });
});

describe("TaskRepositoryImpl.deleteById", () => {
  it("returns true when item existed", async () => {
    sendMock.mockResolvedValueOnce({
      Attributes: baseTask,
    });
    const res = await repo.deleteById(userId, taskId);

    expect(DeleteCommandMock).toHaveBeenCalledWith({
      TableName: "mock-table",
      Key: { userId, taskId },
      ReturnValues: "ALL_OLD",
    });
    expect(res).toBe(true);
  });

  it("returns false when item did not exist", async () => {
    sendMock.mockResolvedValueOnce({ Attributes: undefined });
    const res = await repo.deleteById(userId, taskId);
    expect(res).toBe(false);
  });
});

describe("TaskRepositoryImpl.updateById", () => {
  it("returns null when no updatable fields provided", async () => {
    const res = await repo.updateById(userId, taskId, {});
    expect(res).toBeNull();
    expect(UpdateCommandMock).not.toHaveBeenCalled();
  });

  it("updates title and returns updated item (without userId)", async () => {
    sendMock.mockResolvedValueOnce({
      Attributes: {
        ...baseTask,
        title: "Updated Title",
        updatedAt: "2024-07-01T10:00:00Z",
      },
    });
    const input: TaskUpdateInput = { title: "Updated Title" };
    const res = await repo.updateById(userId, taskId, input);

    expect(UpdateCommandMock).toHaveBeenCalledTimes(1);
    const updArgs = UpdateCommandMock.mock.calls[0][0];
    expect(updArgs.Key).toEqual({ userId, taskId });
    expect(updArgs.UpdateExpression).toContain("#title = :title");
    expect(updArgs.ExpressionAttributeNames["#title"]).toBe("title");
    expect(updArgs.ReturnValues).toBe("ALL_NEW");
    expect(res?.title).toBe("Updated Title");
    expect(res).not.toHaveProperty("userId");
  });

  it("updates status (reserved word) using expression attribute name", async () => {
    sendMock.mockResolvedValueOnce({
      Attributes: {
        ...baseTask,
        status: "in-progress",
        updatedAt: "2024-07-01T10:05:00Z",
      },
    });
    const res = await repo.updateById(userId, taskId, {
      status: "in-progress",
    });

    const updArgs = UpdateCommandMock.mock.calls[0][0];
    expect(updArgs.UpdateExpression).toContain("#status = :status");
    expect(updArgs.ExpressionAttributeNames["#status"]).toBe("status");
    expect(res?.status).toBe("in-progress");
  });

  it("returns null when UpdateCommand response has no Attributes", async () => {
    sendMock.mockResolvedValueOnce({ Attributes: undefined });
    const res = await repo.updateById(userId, taskId, { title: "X" });
    expect(res).toBeNull();
  });
});
