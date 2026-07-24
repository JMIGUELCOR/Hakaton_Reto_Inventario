import type { NextFunction, Request, RequestHandler, Response } from "express";

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function errorBody(code: string, message: string) {
  return { error: { code, message } };
}

/**
 * Envuelve un handler asíncrono para que sus errores lleguen al manejador de
 * errores de Express. En Express 4 una promesa rechazada dentro de un handler
 * NO se captura: se convierte en unhandled rejection, que en Node 20+ termina
 * el proceso. Todo handler `async` debe pasar por aquí.
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}
