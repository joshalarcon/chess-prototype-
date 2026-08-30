export class ApiError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export const Errors = {
  unauthorized: () => new ApiError(401, "Unauthorized"),
  notFound: (what: string) => new ApiError(404, `${what} not found`),
  conflict: (msg: string) => new ApiError(409, msg),
  badRequest: (msg: string) => new ApiError(400, msg),
};
