import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { TaskRepositoryImpl } from "../../repositories/TaskRepositoryImpl";
import { getUserId } from "../../getUserId";
import { ValidationError } from "../../exceptions/ValidationError";
import { UnAuthorizedError } from "../../exceptions/UnAuthorizedError";
import { jsonResponse } from "../../response";
import { paginationSchema } from "../../validators";
import { validate } from "../../validators/validate";

const repo = new TaskRepositoryImpl();

export async function getTasks(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  try {
    const userId = getUserId(event);

    const query = event.queryStringParameters || {};
    let validated: { limit: number; nextToken: string } = validate(
      paginationSchema,
      query
    );
    const { limit, nextToken } = validated;

    const result = await repo.getAll(userId, { limit, nextToken });
    return jsonResponse(200, { data: result });
  } catch (e) {
    if (e instanceof UnAuthorizedError) {
      return jsonResponse(401, { error: e.message });
    }
    if (e instanceof ValidationError) {
      return jsonResponse(400, { error: e.message });
    }
    return jsonResponse(500, { error: e });
  }
}
