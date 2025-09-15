import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { APIGatewayProxyEvent } from "aws-lambda";
import { UnAuthorizedError } from "../../../exceptions/UnAuthorizedError";

let mockDeleted = true;

vi.mock("../../../repositories/TaskRepositoryImpl", () => {
  return {
    TaskRepositoryImpl: class {
      async deleteById() {
        return mockDeleted;
      }
    },
  };
});

vi.mock("../../../getUserId", () => ({
  getUserId: vi.fn(),
}));

import { deleteTask } from "../delete";
import { getUserId } from "../../../getUserId";

function eventWithId(id: string): APIGatewayProxyEvent {
  return {
    pathParameters: { id },
  } as unknown as APIGatewayProxyEvent;
}

describe("deleteTask handler", () => {
  beforeEach(() => {
    mockDeleted = true;
    vi.mocked(getUserId).mockReturnValue("user-1");
  });

  afterEach(() => vi.restoreAllMocks());

  it("returns 200 deleted true", async () => {
    const res = await deleteTask(
      eventWithId("11111111-1111-4111-8111-111111111111")
    );
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).deleted).toBe(true);
  });

  it("returns 200 deleted false when not found", async () => {
    mockDeleted = false;
    const res = await deleteTask(
      eventWithId("11111111-1111-4111-8111-111111111111")
    );
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).deleted).toBe(false);
  });

  it("returns 400 on invalid id", async () => {
    const res = await deleteTask(eventWithId("not-a-uuid"));
    expect(res.statusCode).toBe(400);
  });

  it("returns 401 unauthorized", async () => {
    vi.mocked(getUserId).mockImplementation(() => {
      throw new UnAuthorizedError();
    });
    const res = await deleteTask(
      eventWithId("11111111-1111-4111-8111-111111111111")
    );
    expect(res.statusCode).toBe(401);
  });

  it("returns 500 on repository error", async () => {
    const { TaskRepositoryImpl } = await import(
      "../../../repositories/TaskRepositoryImpl"
    );
    vi.spyOn(TaskRepositoryImpl.prototype, "deleteById").mockRejectedValueOnce(
      new Error("boom")
    );
    const res = await deleteTask(
      eventWithId("11111111-1111-4111-8111-111111111111")
    );
    expect(res.statusCode).toBe(500);
    expect(JSON.parse(res.body).error).toBeDefined();
  });
});
