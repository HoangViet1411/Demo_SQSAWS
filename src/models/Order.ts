import dynamoose from '../config/dynamoose';

export interface IOrder {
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

const OrderSchema = new dynamoose.Schema({
  id: {
    type: String,
    hashKey: true,
  },
  userId: {
    type: String,
    required: true,
    index: {
      name: 'userId-index',
      type: 'global',
    },
  },
  products: {
    type: Array,
    schema: [{
      type: Object,
      schema: {
        productId: String,
        name: String,
        price: Number,
        quantity: Number,
      },
    }],
    required: true,
  },
  total: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending',
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed'],
    default: 'pending',
  },
  errorMessage: {
    type: String,
    required: false,
  },
}, {
  timestamps: true,
});

export const Order = dynamoose.model('Orders', OrderSchema);