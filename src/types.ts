export type PackageTier = 'starter' | 'pro' | 'elite' | 'supreme';

export type PaymentMethod = 'SadaPay';

export type OrderStatus =
  | 'Pending'
  | 'Payment Verified'
  | 'Processing'
  | 'Completed'
  | 'Rejected';

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  'Pending',
  'Payment Verified',
  'Processing',
  'Completed',
];

export const ALL_ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Payment Verified',
  'Processing',
  'Completed',
  'Rejected',
];

export interface DiamondPackage {
  id: string;
  diamonds: number;
  pricePkr: number;
  tier: PackageTier;
  sortOrder: number;
  active: boolean;
  updatedAt?: unknown;
}

export interface PaymentSettings {
  sadaPayTitle: string;
  sadaPayNumber: string;
  sadaPayInstructions: string;
  updatedAt?: unknown;
}

export interface OrderRecord {
  orderId: string;
  playerUid: string;
  playerName: string;
  packageId: string;
  diamonds: number;
  pricePkr: number;
  paymentMethod: PaymentMethod;
  screenshotUrl: string;
  status: OrderStatus;
  paymentVerified: boolean;
  deliveryVerified: boolean;
  adminNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const VALIDATION_RULES = {
  packageIdPattern: /^[a-zA-Z0-9_-]{1,64}$/,
  orderIdPattern: /^FF-[A-Z0-9]{6,10}$/,
  playerUidPattern: /^[0-9]{6,15}$/,
  playerNameMin: 2,
  playerNameMax: 32,
  sadaPayTitleMin: 2,
  sadaPayTitleMax: 80,
  sadaPayNumberPattern: /^[0-9+\-\s]{7,20}$/,
  instructionsMax: 300,
  adminNoteMax: 300,
  screenshotUrlPattern: /^\/api\/screenshots\/[a-f0-9-]+\.(png|jpg|webp)$/,
} as const;
