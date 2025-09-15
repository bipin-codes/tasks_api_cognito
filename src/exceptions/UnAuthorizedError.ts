export class UnAuthorizedError extends Error {
  constructor(message = "UnAuthorized Error") {
    super(message);
    this.name = "UnAuthorized Error";
  }
}
