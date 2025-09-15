import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { getUserId } from "../../getUserId";
import { TaskRepositoryImpl } from "../../repositories/TaskRepositoryImpl";
import { getByIdSchema } from "../../validators/index";
import { validate } from "../../validators/validate";
import { UnAuthorizedError } from "../../exceptions/UnAuthorizedError";
import { ValidationError } from "../../exceptions/ValidationError";
import { jsonResponse } from "../../response";

const repo = new TaskRepositoryImpl();

export async function getTaskById(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  try {
    const userId = getUserId(event);

    const pathParams = event.pathParameters || {};
    let validated: { id: string };
    try {
      validated = validate(getByIdSchema, pathParams);
    } catch (e) {
      if (e instanceof ValidationError) {
        return jsonResponse(400, { error: e.message });
      }
      throw e;
    }

    const task = await repo.getById(userId, validated.id);
    if (!task) {
      return jsonResponse(404, { error: "Task not found" });
    }
    return jsonResponse(200, task);
  } catch (e) {
    if (e instanceof UnAuthorizedError) {
      return jsonResponse(401, { error: e.message });
    }
    if (e instanceof ValidationError) {
      return jsonResponse(400, { error: e.message });
    }
    return jsonResponse(500, { error: "Internal Server Error" });
  }
}
