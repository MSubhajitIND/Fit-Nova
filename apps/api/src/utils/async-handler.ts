import type { NextFunction, Request, RequestHandler, Response } from "express";

export const asyncHandler = <Req extends Request = Request>(
  handler: (request: Req, response: Response, next: NextFunction) => Promise<unknown>
): RequestHandler => {
  return (request, response, next) => {
    void handler(request as Req, response, next).catch(next);
  };
};
