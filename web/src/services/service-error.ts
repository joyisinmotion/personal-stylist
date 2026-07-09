export class ServiceError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ServiceError";
  }

  static badRequest(code: string, message: string) {
    return new ServiceError(400, code, message);
  }

  static unauthorized(code: string, message: string) {
    return new ServiceError(401, code, message);
  }

  static conflict(code: string, message: string) {
    return new ServiceError(409, code, message);
  }

  static notFound(code: string, message: string) {
    return new ServiceError(404, code, message);
  }
}
