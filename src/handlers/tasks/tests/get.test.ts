import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getTasks } from "../get";
import { APIGatewayProxyEvent } from "aws-lambda";
import * as userIdModule from "../../../getUserId";
import { UnAuthorizedError } from "../../../exceptions/UnAuthorizedError";

const mockTasks = [
  {
    taskId: "1",
    title: "Task 1",
    description: "Desc 1",
    status: "pending",
    createdAt: "2024-06-01T10:00:00Z",
  },
  {
    taskId: "2",
    title: "Task 2",
    description: "Desc 2",
    status: "completed",
    createdAt: "2024-06-02T10:00:00Z",
  },
];

vi.mock("../../../repositories/TaskRepositoryImpl", () => {
  return {
    TaskRepositoryImpl: class {
      async getAll(
        userId: string,
        options?: { limit?: number; nextToken?: string }
      ) {
        return {
          items: mockTasks,
          nextToken: undefined,
        };
      }
    },
  };
});

describe("getTasks handler", () => {
  let event: APIGatewayProxyEvent;

  beforeEach(() => {
    event = {
      queryStringParameters: {},
      pathParameters: {},
      body: null,
      headers: {},
      requestContext: { authorizer: { claims: { sub: "test-user-id" } } },
    } as unknown as APIGatewayProxyEvent;
    vi.spyOn(userIdModule, "getUserId").mockReturnValue("test-user-id");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns 200 and tasks array", async () => {
    const result = await getTasks(event);
    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body);
    expect(body.data.items).toHaveLength(2);
    expect(body.data.items[0].title).toBe("Task 1");
  });

  it("returns 401 if userId is missing", async () => {
    vi.spyOn(userIdModule, "getUserId").mockImplementationOnce(() => {
      throw new UnAuthorizedError();
    });
    const result = await getTasks(event);
    expect(result.statusCode).toBe(401);
    expect(JSON.parse(result.body).error).toBeDefined();
  });

  it("validates pagination params", async () => {
    event.queryStringParameters = { limit: "5", nextToken: "invalidtoken" };
    const result = await getTasks(event);
    expect(result.statusCode).toBe(200);
    expect(JSON.parse(result.body).data.items).toHaveLength(2);
  });

  it("returns 500 on repository error", async () => {
    const { TaskRepositoryImpl } = await import(
      "../../../repositories/TaskRepositoryImpl"
    );
    vi.spyOn(TaskRepositoryImpl.prototype, "getAll").mockRejectedValueOnce(
      new Error("boom")
    );
    const result = await getTasks(event);
    expect(result.statusCode).toBe(500);
    expect(JSON.parse(result.body).error).toBeDefined();
  });
});
