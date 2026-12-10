export type ProductCategory = "t-shirts" | "caps";

export type CollectionTag = "new-arrivals" | "best-sellers" | "limited-drops";

export type PaymentMethodCode = "gcash" | "maya" | "bank_transfer" | "cod";

export type PaymentStatus =
  | "Awaiting Payment"
  | "Awaiting Receipt"
  | "Payment Verification"
  | "Payment Confirmed"
  | "Payment Rejected";

export type FulfillmentStatus =
  | "Order Placed"
  | "Preparing Parcel"
  | "Shipped"
  | "Out for Delivery"
  | "Delivered"
  | "Cancelled";

export interface ProductColor {
  name: string;
  hex: string;
}

export interface ProductImages {
  front: string;
  back: string;
  detail: string;
  model: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: ProductCategory;
  collections: CollectionTag[];
  pricePhp: number;
  description: string;
  details: string[];
  sizes: string[];
  colors: ProductColor[];
  images: ProductImages;
  stock: number;
  isPlaceholder: boolean;
  featuredOrder: number;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  category: ProductCategory;
  pricePhp: number;
  image: string;
  size: string;
  color: string;
  quantity: number;
  maxStock: number;
}

export interface PaymentMethodConfig {
  code: PaymentMethodCode;
  label: string;
  enabled: boolean;
  requiresQr: boolean;
  accountName: string;
  accountNumber: string;
  instructions: string;
  qrImageUrl: string;
  updatedAt: string;
}

export interface GoogleFormPrefillEntries {
  orderRef: string;
  fullName: string;
  email: string;
  paymentMethod: string;
  amountPaid: string;
}

export interface StoreSettings {
  shippingFeePhp: number;
  freeShippingThresholdPhp: number;
  googleFormUrl: string;
  googleSheetUrl: string;
  googleFormPrefillEntries: GoogleFormPrefillEntries;
  googleFormRequiresSignin: boolean;
  webhookSecret: string;
  heroImageUrl: string;
  campaignImage1Url: string;
  campaignImage2Url: string;
  aboutImageUrl: string;
}

export interface OrderItemRecord {
  id: string;
  orderId: string;
  productId: string;
  productSlug: string;
  productName: string;
  productImage: string;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
  unitPricePhp: number;
  lineTotalPhp: number;
}

export interface OrderRecord {
  id: string;
  orderRef: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingProvince: string;
  shippingPostal: string;
  deliveryNotes: string;
  subtotalPhp: number;
  shippingFeePhp: number;
  totalPhp: number;
  paymentMethod: PaymentMethodCode;
  paymentStatus: PaymentStatus;
  receiptSource: "google_form" | "direct_upload" | null;
  receiptTransactionRef: string | null;
  receiptPaymentDate: string | null;
  receiptAmountPaid: number | null;
  receiptUrl: string | null;
  receiptSubmittedAt: string | null;
  adminNotes: string;
  verifiedAt: string | null;
  fulfillmentStatus: FulfillmentStatus;
  courierName: string;
  trackingNumber: string;
  trackingUrl: string;
  shippedAt: string | null;
  deliveredAt: string | null;
  shippingUpdateNote: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItemRecord[];
}

export interface ProductReview {
  id: string;
  productId: string;
  productName?: string;
  productSlug?: string;
  orderRef: string;
  reviewerName: string;
  rating: number | null;
  comment: string;
  imageUrls: string[];
  videoUrl: string | null;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface ProductReviewStats {
  totalReviews: number;
  ratedCount: number;
  averageRating: number | null;
}

export interface AdminPaymentSummary {
  totalOrders: number;
  awaitingPayment: number;
  awaitingReceipt: number;
  forVerification: number;
  confirmedPayments: number;
  rejectedPayments: number;
  totalVerifiedRevenuePhp: number;
}
