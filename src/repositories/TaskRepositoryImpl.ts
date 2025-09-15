import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  QueryCommand,
  QueryCommandInput,
  DeleteCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { ITaskRepository } from "./ITaskRepository";
import { Task, TaskCreateInput, TaskOutput, TaskUpdateInput } from "../types";
import { randomUUID } from "crypto";
import { ValidationError } from "../exceptions/ValidationError";
import { NotFoundError } from "../exceptions/NotFoundError";

const TABLE = process.env.DYNAMODB_TABLE!;

const client = new DynamoDBClient({});
const doc = DynamoDBDocumentClient.from(client, {
  marshallOptions: { removeUndefinedValues: true },
});

export class TaskRepositoryImpl implements ITaskRepository {
  async getById(userId: string, taskId: string): Promise<TaskOutput | null> {
    const res = await doc.send(
      new GetCommand({
        TableName: TABLE,
        Key: { userId, taskId },
      })
    );
    if (!res.Item) throw new NotFoundError();

    const { userId: _, ...taskWithoutUserId } = res.Item as Task;
    return taskWithoutUserId;
  }

  async getAll(
    userId: string,
    options?: { limit?: number; nextToken?: string }
  ): Promise<{ items: TaskOutput[]; nextToken?: string }> {
    const params: QueryCommandInput = {
      TableName: TABLE,
      KeyConditionExpression: "userId = :uid",
      ExpressionAttributeValues: { ":uid": userId },
      ProjectionExpression: "taskId, title, description, #status, createdAt",
      ExpressionAttributeNames: { "#status": "status" },
      Limit: options?.limit,
    };

    if (options?.nextToken) {
      try {
        params.ExclusiveStartKey = JSON.parse(
          Buffer.from(options.nextToken, "base64").toString("utf-8")
        );
      } catch {
        throw new ValidationError("Invalid nextToken");
      }
    }

    const res = await doc.send(new QueryCommand(params));
    let items = (res.Items as TaskOutput[]) || [];

    let nextToken;
    if (res.LastEvaluatedKey) {
      nextToken = Buffer.from(JSON.stringify(res.LastEvaluatedKey)).toString(
        "base64"
      );
    }
    return { items, nextToken };
  }

  async create(userId: string, task: TaskCreateInput): Promise<TaskOutput> {
    const createdTask: Task = {
      ...task,
      userId,
      createdAt: new Date().toISOString(),
      taskId: randomUUID(),
    };

    await doc.send(
      new PutCommand({
        Item: createdTask,
        TableName: TABLE,
      })
    );
    const { userId: _, ...taskWithoutUserId } = createdTask;
    return taskWithoutUserId;
  }

  async deleteById(userId: string, taskId: string): Promise<boolean> {
    const res = await doc.send(
      new DeleteCommand({
        TableName: TABLE,
        Key: { userId, taskId },
        ReturnValues: "ALL_OLD",
      })
    );
    return !!res.Attributes;
  }

  async updateById(
    userId: string,
    taskId: string,
    input: TaskUpdateInput
  ): Promise<TaskOutput | null> {
    const fields: string[] = [];
    const names: Record<string, string> = {};
    const values: Record<string, any> = {};

    for (const [k, v] of Object.entries(input)) {
      if (v === undefined) continue;
      fields.push(`#${k} = :${k}`);
      names[`#${k}`] = k; //using # to prevent status field (which is a reserved keyword) to through error.
      values[`:${k}`] = v;
    }

    if (!fields.length) return null;

    fields.push("#updatedAt = :updatedAt");
    names["#updatedAt"] = "updatedAt";
    values[":updatedAt"] = new Date().toISOString();

    const res = await doc.send(
      new UpdateCommand({
        TableName: TABLE,
        Key: { userId, taskId },
        UpdateExpression: "SET " + fields.join(", "),
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
        ReturnValues: "ALL_NEW",
        ConditionExpression:
          "attribute_exists(userId) AND attribute_exists(taskId)",
      })
    );
    if (!res.Attributes) return null;
    const { userId: _, ...taskWithoutUserId } = res.Attributes as any;
    return taskWithoutUserId;
  }
}
