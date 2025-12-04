import { SQSEvent } from 'aws-lambda';
import { orderService } from '../services/orderService';

// Simulate payment API
async function processPayment(orderId: string, total: number): Promise<boolean> {
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Simulate 10% failure rate
  if (Math.random() < 0.1) {
    throw new Error('Payment gateway timeout');
  }
  
  console.log(`Payment processed for order ${orderId}: $${total}`);
  return true;
}

export const handler = async (event: SQSEvent) => {
  const results = [];

  for (const record of event.Records) {
    try {
      const orderData = JSON.parse(record.body);
      console.log('Processing order:', orderData);

      // Validate
      const validation = orderService.validateOrder(orderData);
      if (!validation.valid) {
        throw new Error(validation.error || 'Invalid order');
      }

      // Create order in DB
      const order = await orderService.createOrder(orderData);
      console.log('Order created:', order.id);

      // Update status to processing
      await orderService.updateOrderStatus(order.id, 'processing');

      // Simulate payment
      try {
        const paymentSuccess = await processPayment(order.id, order.total);
        
        if (paymentSuccess) {
          await orderService.updateOrderStatus(order.id, 'completed', 'paid');
          console.log(`Order ${order.id} completed successfully`);
        } else {
          throw new Error('Payment failed');
        }
      } catch (paymentError) {
        await orderService.updateOrderStatus(
          order.id,
          'failed',
          'failed',
          paymentError instanceof Error ? paymentError.message : 'Payment failed'
        );
        throw paymentError; // Re-throw để SQS retry
      }

      results.push({
        messageId: record.messageId,
        status: 'success',
        orderId: order.id,
      });
    } catch (error) {
      console.error('Error processing order:', error);
      
      results.push({
        messageId: record.messageId,
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      
      // Re-throw để Lambda mark as failed → SQS retry
      throw error;
    }
  }

  return {
    statusCode: 200,
    body: JSON.stringify({ processed: results.length, results }),
  };
};