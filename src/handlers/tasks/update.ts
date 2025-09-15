import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { getUserId } from "../../getUserId";
import { TaskRepositoryImpl } from "../../repositories/TaskRepositoryImpl";
import { updateTaskSchema } from "../../validators/index";
import { validate } from "../../validators/validate";
import { UnAuthorizedError } from "../../exceptions/UnAuthorizedError";
import { ValidationError } from "../../exceptions/ValidationError";
import { jsonResponse } from "../../response";
import { TaskUpdateInput } from "../../types";

const repo = new TaskRepositoryImpl();

export async function updateTask(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  try {
    const userId = getUserId(event);

    const pathParams = event.pathParameters || {};
    const body = event.body ? JSON.parse(event.body) : {};
    const payload = { ...pathParams, ...body };

    let validated: TaskUpdateInput & { id: string };
    validated = validate(updateTaskSchema, payload);

    const { id, ...updateFields } = validated;
    const updated = await repo.updateById(userId, id, updateFields);
    if (!updated) {
      return jsonResponse(404, {
        error: "Task not found or no fields to update",
      });
    }
    return jsonResponse(200, updated);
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
