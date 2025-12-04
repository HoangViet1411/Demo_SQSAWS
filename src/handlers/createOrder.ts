import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';
import { successResponse, errorResponse } from '../utils/response';
import { orderService } from '../services/orderService';
import { CreateOrderDto } from '../types';

const sqsClient = new SQSClient({
  region: process.env.AWS_REGION || 'us-east-1',
  endpoint: process.env.USE_LOCALSTACK === 'true' 
    ? process.env.AWS_ENDPOINT_URL || `http://${process.env.LOCALSTACK_HOSTNAME || 'localhost'}:4566`
    : undefined,
});

const ORDERS_QUEUE_URL = process.env.ORDERS_QUEUE_URL || '';

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    if (!event.body) {
      return errorResponse('Request body is required', 400);
    }

    const orderData: CreateOrderDto = JSON.parse(event.body);
    
    // Validate order
    const validation = orderService.validateOrder(orderData);
    if (!validation.valid) {
      return errorResponse(validation.error || 'Invalid order', 400);
    }

    // Gửi message vào SQS queue
    const messageBody = JSON.stringify({
      userId: orderData.userId,
      products: orderData.products,
      total: orderData.total,
      timestamp: new Date().toISOString(),
    });

    await sqsClient.send(
      new SendMessageCommand({
        QueueUrl: ORDERS_QUEUE_URL,
        MessageBody: messageBody,
      })
    );

    return successResponse(
      {
        message: 'Order received and queued for processing',
        orderData,
      },
      202
    );
  } catch (error) {
    console.error('Error creating order:', error);
    const message = error instanceof Error ? error.message : 'Failed to create order';
    return errorResponse(message, 500);
  }
};