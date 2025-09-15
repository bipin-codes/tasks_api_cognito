import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { getUserId } from "../../getUserId";
import { TaskRepositoryImpl } from "../../repositories/TaskRepositoryImpl";
import { deleteTaskSchema } from "../../validators/index";
import { validate } from "../../validators/validate";
import { UnAuthorizedError } from "../../exceptions/UnAuthorizedError";
import { ValidationError } from "../../exceptions/ValidationError";
import { jsonResponse } from "../../response";

const repo = new TaskRepositoryImpl();

export async function deleteTask(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  try {
    const userId = getUserId(event);

    const pathParams = event.pathParameters || {};
    let validated: { id: string };
    validated = validate(deleteTaskSchema, pathParams);

    const deleted = await repo.deleteById(userId, validated.id);
    return jsonResponse(200, { deleted });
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
