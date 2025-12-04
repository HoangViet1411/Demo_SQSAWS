export interface CreateOrderDto {
    userId: string;
    products: Array<{
      productId: string;
      name: string;
      price: number;
      quantity: number;
    }>;
    total: number;
  }
  
  export interface OrderResponse {
    id: string;
    userId: string;
    products: Array<{
      productId: string;
      name: string;
      price: number;
      quantity: number;
    }>;
    total: number;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    paymentStatus: 'pending' | 'paid' | 'failed';
    createdAt: string;
    updatedAt: string;
    errorMessage?: string;
  }