import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { APIGatewayProxyEvent } from "aws-lambda";
import { UnAuthorizedError } from "../../../exceptions/UnAuthorizedError";
let mockCreated: any;

vi.mock("../../../repositories/TaskRepositoryImpl", () => {
  return {
    TaskRepositoryImpl: class {
      async create(userId: string, input: any) {
        return mockCreated;
      }
    },
  };
});

vi.mock("../../../getUserId", () => ({
  getUserId: vi.fn(),
}));

import { createTask } from "../create";
import { getUserId } from "../../../getUserId";

function baseEvent(body: any): APIGatewayProxyEvent {
  return {
    body: JSON.stringify(body),
  } as unknown as APIGatewayProxyEvent;
}

describe("createTask handler", () => {
  beforeEach(() => {
    mockCreated = {
      taskId: "t1",
      title: "New",
      description: "Desc",
      status: "pending",
      createdAt: "2025-01-01T00:00:00Z",
    };
    vi.mocked(getUserId).mockReturnValue("user-1");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns 200 on success", async () => {
    const res = await createTask(
      baseEvent({ title: "New", description: "Desc", status: "pending" })
    );
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.taskId).toBe("t1");
  });

  it("returns 400 on validation error (missing title)", async () => {
    const res = await createTask(baseEvent({ status: "pending" }));
    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body).error).toBeDefined();
  });

  it("returns 401 when unauthorized", async () => {
    vi.mocked(getUserId).mockImplementation(() => {
      throw new UnAuthorizedError();
    });
    const res = await createTask(baseEvent({ title: "X", status: "pending" }));
    expect(res.statusCode).toBe(401);
  });

  it("returns 500 on unexpected repository error", async () => {
    const { TaskRepositoryImpl } = await import(
      "../../../repositories/TaskRepositoryImpl"
    );
    vi.spyOn(TaskRepositoryImpl.prototype, "create").mockRejectedValueOnce(
      new Error("boom")
    );
    const res = await createTask(
      baseEvent({ title: "New", description: "Desc", status: "pending" })
    );
    expect(res.statusCode).toBe(500);
    const body = JSON.parse(res.body);
    expect(body.error).toBeDefined();
  });
});
