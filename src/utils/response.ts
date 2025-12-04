import { APIGatewayProxyResult } from 'aws-lambda';

export function successResponse(
  data: any,
  statusCode: number = 200,
  message?: string
): APIGatewayProxyResult {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
    body: JSON.stringify({
      success: true,
      message,
      data,
    }),
  };
}

export function errorResponse(
  message: string,
  statusCode: number = 500
): APIGatewayProxyResult {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
    body: JSON.stringify({
      success: false,
      error: message,
    }),
  };
}