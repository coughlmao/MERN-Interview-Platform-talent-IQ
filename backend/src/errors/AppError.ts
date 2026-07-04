export default class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);

    this.name = "AppError";

    // Restore prototype chain
    Object.setPrototypeOf(this, new.target.prototype);

    // Preserve stack trace
    Error.captureStackTrace?.(this, this.constructor);
  }
}
