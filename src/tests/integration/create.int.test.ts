import { describe, it, expect, beforeEach } from "vitest";
import { APIGatewayProxyEvent } from "aws-lambda";
import { createTask } from "../../handlers/tasks/create";
import { PutCommand } from "@aws-sdk/lib-dynamodb";
import { mockClient } from "aws-sdk-client-mock";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

process.env.DYNAMODB_TABLE = "tasks-int-test-table";

const ddbMock = mockClient(DynamoDBDocumentClient as any);

function event(body: any, auth: boolean = true): APIGatewayProxyEvent {
  return {
    body: JSON.stringify(body),

    requestContext: auth
      ? {
          authorizer: {
            claims: {
              sub: "int-user-123",
            },
          },
        }
      : ({} as any),
  } as unknown as APIGatewayProxyEvent;
}

beforeEach(() => {
  ddbMock.reset();
});

describe("INTEGRATION createTask handler", () => {
  it("creates task successfully", async () => {
    ddbMock.on(PutCommand).resolves({});

    const res = await createTask(
      event({
        title: "Integration Task",
        description: "Desc",
        status: "pending",
      })
    );

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    const call = ddbMock.commandCalls(PutCommand)[0];
    expect(call.args[0].input.TableName).toBe("mock-table");
  });

  it("returns 400 on validation error (missing title)", async () => {
    const res = await createTask(
      event({
        // title missing
        status: "pending",
      })
    );
    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body).error).toBeDefined();
    expect(ddbMock.commandCalls(PutCommand).length).toBe(0);
  });

  it("returns 401 when unauthorized (no sub claim)", async () => {
    const res = await createTask(
      event({ title: "X", status: "pending" }, false)
    );
    expect(res.statusCode).toBe(401);
    expect(ddbMock.commandCalls(PutCommand).length).toBe(0);
  });

  it("returns 500 when DynamoDB Put fails", async () => {
    ddbMock.on(PutCommand).rejects(new Error("DDB failure"));

    const res = await createTask(
      event({
        title: "Failure",
        status: "pending",
      })
    );
    expect(res.statusCode).toBe(500);
    const body = JSON.parse(res.body);
    expect(body.error).toBeDefined();
  });
});
