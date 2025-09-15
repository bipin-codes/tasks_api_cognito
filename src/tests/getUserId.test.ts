import { describe, it, expect } from "vitest";

import { APIGatewayProxyEvent } from "aws-lambda";
import { getUserId } from "../getUserId";
import { UnAuthorizedError } from "../exceptions/UnAuthorizedError";

describe("getUserId", () => {
  it("returns userId when present", () => {
    const event = {
      requestContext: {
        authorizer: {
          claims: {
            sub: "test-user-id",
          },
        },
      },
    } as unknown as APIGatewayProxyEvent;

    expect(getUserId(event)).toBe("test-user-id");
  });

  it("throws UnAuthorizedError when userId is missing", () => {
    const event = {
      requestContext: {
        authorizer: {
          claims: {},
        },
      },
    } as unknown as APIGatewayProxyEvent;

    expect(() => getUserId(event)).toThrow(UnAuthorizedError);
  });

  it("throws UnAuthorizedError when authorizer is missing", () => {
    const event = {
      requestContext: {},
    } as unknown as APIGatewayProxyEvent;

    expect(() => getUserId(event)).toThrow(UnAuthorizedError);
  });

  it("throws UnAuthorizedError when requestContext is missing", () => {
    const event = {} as unknown as APIGatewayProxyEvent;

    expect(() => getUserId(event)).toThrow(UnAuthorizedError);
  });
});
