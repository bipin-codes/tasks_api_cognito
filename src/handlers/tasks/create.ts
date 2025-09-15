import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { TaskRepositoryImpl } from "../../repositories/TaskRepositoryImpl";
import { getUserId } from "../../getUserId";
import { validate } from "../../validators/validate";
import { createTaskSchema } from "../../validators/index";
import { ValidationError } from "../../exceptions/ValidationError";
import { UnAuthorizedError } from "../../exceptions/UnAuthorizedError";
import { jsonResponse } from "../../response";
import { TaskCreateInput } from "../../types";

const repo = new TaskRepositoryImpl();

export async function createTask(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  try {
    const userId = getUserId(event);
    const payload = JSON.parse(event.body ?? "{}");

    let validated: TaskCreateInput;
    validated = validate(createTaskSchema, payload);

    const result = await repo.create(userId, validated);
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
