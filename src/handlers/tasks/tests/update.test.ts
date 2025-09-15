import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { APIGatewayProxyEvent } from "aws-lambda";
import { UnAuthorizedError } from "../../../exceptions/UnAuthorizedError";

let mockUpdated: any | null;

vi.mock("../../../repositories/TaskRepositoryImpl", () => {
  return {
    TaskRepositoryImpl: class {
      async updateById(_: string, __: string, ___: any) {
        return mockUpdated;
      }
    },
  };
});

vi.mock("../../../getUserId", () => ({
  getUserId: vi.fn(),
}));

import { updateTask } from "../update";
import { getUserId } from "../../../getUserId";

function eventWith(id: string, body: any): APIGatewayProxyEvent {
  return {
    pathParameters: { id },
    body: JSON.stringify(body),
  } as unknown as APIGatewayProxyEvent;
}

describe("updateTask handler", () => {
  beforeEach(() => {
    mockUpdated = {
      taskId: "t1",
      title: "Updated",
      status: "completed",
      createdAt: "2025-01-01T00:00:00Z",
      updatedAt: "2025-01-02T00:00:00Z",
    };
    vi.mocked(getUserId).mockReturnValue("user-1");
  });

  afterEach(() => vi.restoreAllMocks());

  it("returns 200 on success", async () => {
    const res = await updateTask(
      eventWith("11111111-1111-4111-8111-111111111111", {
        title: "Updated",
      })
    );
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).title).toBe("Updated");
  });

  it("returns 404 when repository returns null", async () => {
    mockUpdated = null;
    const res = await updateTask(
      eventWith("11111111-1111-4111-8111-111111111111", { title: "X" })
    );
    expect(res.statusCode).toBe(404);
  });

  it("returns 400 on invalid id (validation error)", async () => {
    const res = await updateTask(eventWith("bad-id", { title: "X" }));
    expect(res.statusCode).toBe(400);
  });

  it("returns 401 unauthorized", async () => {
    vi.mocked(getUserId).mockImplementation(() => {
      throw new UnAuthorizedError();
    });
    const res = await updateTask(
      eventWith("11111111-1111-4111-8111-111111111111", { title: "X" })
    );
    expect(res.statusCode).toBe(401);
  });

  it("returns 500 on repository error", async () => {
    const { TaskRepositoryImpl } = await import(
      "../../../repositories/TaskRepositoryImpl"
    );
    vi.spyOn(TaskRepositoryImpl.prototype, "updateById").mockRejectedValueOnce(
      new Error("boom")
    );
    const res = await updateTask(
      eventWith("11111111-1111-4111-8111-111111111111", { title: "Updated" })
    );
    expect(res.statusCode).toBe(500);
    expect(JSON.parse(res.body).error).toBeDefined();
  });
});
