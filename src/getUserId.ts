import { APIGatewayProxyEvent } from "aws-lambda";
import { UnAuthorizedError } from "./exceptions/UnAuthorizedError";

function parseUserId(event: APIGatewayProxyEvent): string | undefined {
  return (event as any)?.requestContext?.authorizer?.claims?.sub;
}

export function getUserId(event: APIGatewayProxyEvent): string {
  const userId = parseUserId(event);
  if (!userId) {
    throw new UnAuthorizedError();
  }
  return userId;
}
