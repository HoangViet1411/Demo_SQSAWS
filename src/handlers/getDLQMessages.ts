import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { SQSClient, ReceiveMessageCommand, GetQueueAttributesCommand } from '@aws-sdk/client-sqs';
import { successResponse, errorResponse } from '../utils/response';

const sqsClient = new SQSClient({
  region: process.env.AWS_REGION || 'us-east-1',
  endpoint: process.env.USE_LOCALSTACK === 'true' 
    ? process.env.AWS_ENDPOINT_URL || `http://${process.env.LOCALSTACK_HOSTNAME || 'localhost'}:4566`
    : undefined,
});

const DLQ_URL = process.env.ORDERS_DLQ_URL || '';

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    const maxMessages = parseInt(event.queryStringParameters?.maxMessages || '10', 10);

    // Get queue attributes
    const attributesResponse = await sqsClient.send(
      new GetQueueAttributesCommand({
        QueueUrl: DLQ_URL,
        AttributeNames: ['ApproximateNumberOfMessages'],
      })
    );

    // Receive messages
    const receiveResponse = await sqsClient.send(
      new ReceiveMessageCommand({
        QueueUrl: DLQ_URL,
        MaxNumberOfMessages: maxMessages,
        AttributeNames: ['All'],
      })
    );

    const messages = (receiveResponse.Messages || []).map((msg: any) => ({
      messageId: msg.MessageId,
      receiptHandle: msg.ReceiptHandle,
      body: JSON.parse(msg.Body || '{}'),
      attributes: msg.Attributes,
      approximateReceiveCount: msg.Attributes?.ApproximateReceiveCount || '0',
    }));

    return successResponse({
      approximateNumberOfMessages: attributesResponse.Attributes?.ApproximateNumberOfMessages || '0',
      messages,
    });
  } catch (error) {
    console.error('Error getting DLQ messages:', error);
    const message = error instanceof Error ? error.message : 'Failed to get DLQ messages';
    return errorResponse(message, 500);
  }
};