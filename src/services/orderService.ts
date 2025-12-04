import { Order, IOrder } from '../models/Order';
import { v4 as uuidv4 } from 'uuid';
import { CreateOrderDto } from '../types';

export class OrderService {
  async createOrder(orderData: CreateOrderDto): Promise<IOrder> {
    const order = new Order({
      id: uuidv4(),
      userId: orderData.userId,
      products: orderData.products,
      total: orderData.total,
      status: 'pending',
      paymentStatus: 'pending',
    });

    return await order.save() as unknown as IOrder;
  }

  async getOrderById(orderId: string): Promise<IOrder | null> {
    const order = await Order.get(orderId);
    return order as unknown as IOrder | null;
  }

  async updateOrderStatus(
    orderId: string,
    status: IOrder['status'],
    paymentStatus?: IOrder['paymentStatus'],
    errorMessage?: string
  ): Promise<IOrder | null> {
    const order = await Order.get(orderId);
    if (!order) return null;

    order.status = status;
    if (paymentStatus) order.paymentStatus = paymentStatus;
    if (errorMessage) order.errorMessage = errorMessage;
    order.updatedAt = new Date().toISOString();

    return await order.save() as unknown as IOrder;
  }

  validateOrder(orderData: CreateOrderDto): { valid: boolean; error?: string } {
    const calculatedTotal = orderData.products.reduce(
      (sum, product) => sum + product.price * product.quantity,
      0
    );

    if (Math.abs(calculatedTotal - orderData.total) > 0.01) {
      return {
        valid: false,
        error: `Total mismatch. Calculated: ${calculatedTotal}, Provided: ${orderData.total}`,
      };
    }

    if (orderData.products.length === 0) {
      return {
        valid: false,
        error: 'Order must have at least one product',
      };
    }

    return { valid: true };
  }
}

export const orderService = new OrderService();