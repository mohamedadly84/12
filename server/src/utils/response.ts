import { Response } from 'express';

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  meta?: Record<string, any>;
}

export function successResponse<T>(res: Response, data: T, message?: string, statusCode: number = 200, meta?: Record<string, any>) {
  const response: ApiResponse<T> = {
    success: true,
    data,
    ...(message && { message }),
    ...(meta && { meta }),
  };
  return res.status(statusCode).json(response);
}

export function errorResponse(res: Response, error: string, statusCode: number = 400, message?: string) {
  const response: ApiResponse = {
    success: false,
    error,
    ...(message && { message }),
  };
  return res.status(statusCode).json(response);
}
