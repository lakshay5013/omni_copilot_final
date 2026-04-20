import { NextFunction, Request, Response } from "express";

export function logger(req: Request, _res: Response, next: NextFunction): void {
  const startedAt = new Date().toISOString();
  console.log(`[${startedAt}] ${req.method} ${req.originalUrl}`);
  next();
}
