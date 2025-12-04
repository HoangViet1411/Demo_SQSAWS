import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { SQSClient, SendMessageCommand, DeleteMessageCommand, ReceiveMessageCommand } from '@aws-sdk/client-sqs';
import { successResponse, errorResponse } from '../utils/response';

const sqsClient = new SQSClient({
  region: process.env.AWS_REGION || 'us-east-1',
  endpoint: process.env.USE_LOCALSTACK === 'true' 
    ? process.env.AWS_ENDPOINT_URL || `http://${process.env.LOCALSTACK_HOSTNAME || 'localhost'}:4566`
    : undefined,
});

const DLQ_URL = process.env.ORDERS_DLQ_URL || '';
const MAIN_QUEUE_URL = process.env.ORDERS_QUEUE_URL || '';

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    const receiptHandle = event.pathParameters?.receiptHandle;
    if (!receiptHandle) {
      return errorResponse('receiptHandle is required', 400);
    }

    // Receive message từ DLQ
    const receiveResponse = await sqsClient.send(
      new ReceiveMessageCommand({
        QueueUrl: DLQ_URL,
        MaxNumberOfMessages: 1,
      })
    );

    if (!receiveResponse.Messages || receiveResponse.Messages.length === 0) {
      return errorResponse('Message not found in DLQ', 404);
    }

    // Tìm message với receiptHandle đúng
    const message = receiveResponse.Messages.find(
      msg => msg.ReceiptHandle === receiptHandle
    );

    if (!message) {
      return errorResponse('Message with this receiptHandle not found', 404);
    }

    // Gửi lại vào main queue
    await sqsClient.send(
      new SendMessageCommand({
        QueueUrl: MAIN_QUEUE_URL,
        MessageBody: message.Body || '',
      })
    );

    // Xóa message khỏi DLQ
    await sqsClient.send(
      new DeleteMessageCommand({
        QueueUrl: DLQ_URL,
        ReceiptHandle: receiptHandle,
      })
    );

    return successResponse({
      message: 'Message replayed to main queue',
      messageId: message.MessageId,
    });
  } catch (error) {
    console.error('Error replaying DLQ message:', error);
    const message = error instanceof Error ? error.message : 'Failed to replay message';
    return errorResponse(message, 500);
  }
};