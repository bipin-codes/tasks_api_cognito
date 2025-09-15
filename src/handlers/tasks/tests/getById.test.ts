import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { APIGatewayProxyEvent } from "aws-lambda";
import { UnAuthorizedError } from "../../../exceptions/UnAuthorizedError";

let mockTask: any | null = null;

vi.mock("../../../repositories/TaskRepositoryImpl", () => {
  return {
    TaskRepositoryImpl: class {
      async getById() {
        return mockTask;
      }
    },
  };
});

vi.mock("../../../getUserId", () => ({
  getUserId: vi.fn(),
}));

import { getTaskById } from "../getById";
import { getUserId } from "../../../getUserId";

function eventWithId(id: string): APIGatewayProxyEvent {
  return {
    pathParameters: { id },
  } as unknown as APIGatewayProxyEvent;
}

describe("getTaskById handler", () => {
  beforeEach(() => {
    mockTask = {
      taskId: "t1",
      title: "Sample",
      status: "pending",
      createdAt: "2025-01-01T00:00:00Z",
    };
    vi.mocked(getUserId).mockReturnValue("user-1");
  });

  afterEach(() => vi.restoreAllMocks());

  it("returns 200 with task", async () => {
    const res = await getTaskById(
      eventWithId("11111111-1111-4111-8111-111111111111")
    );
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).taskId).toBe("t1");
  });

  it("returns 404 when not found", async () => {
    mockTask = null;
    const res = await getTaskById(
      eventWithId("11111111-1111-4111-8111-111111111111")
    );
    expect(res.statusCode).toBe(404);
  });

  it("returns 400 on invalid id", async () => {
    const res = await getTaskById(eventWithId("invalid"));
    expect(res.statusCode).toBe(400);
  });

  it("returns 401 unauthorized", async () => {
    vi.mocked(getUserId).mockImplementation(() => {
      throw new UnAuthorizedError();
    });
    const res = await getTaskById(
      eventWithId("11111111-1111-4111-8111-111111111111")
    );
    expect(res.statusCode).toBe(401);
  });

  it("returns 500 on repository error", async () => {
    const { TaskRepositoryImpl } = await import(
      "../../../repositories/TaskRepositoryImpl"
    );
    vi.spyOn(TaskRepositoryImpl.prototype, "getById").mockRejectedValueOnce(
      new Error("boom")
    );
    const res = await getTaskById(
      eventWithId("11111111-1111-4111-8111-111111111111")
    );
    expect(res.statusCode).toBe(500);
    expect(JSON.parse(res.body).error).toBeDefined();
  });
});
