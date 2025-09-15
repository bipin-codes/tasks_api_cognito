import Joi, { Schema } from "joi";
import { ValidationError } from "../exceptions/ValidationError";

export function validate<T>(schema: Schema, body: any): T {
  const { error, value } = schema.validate(body, {
    abortEarly: false,
    stripUnknown: true,
  });
  if (error) {
    throw new ValidationError(error.details.map((d) => d.message).join("; "));
  }
  return value as T;
}
