export type Role = "CUSTOMER" | "OPERATOR" | "ADMIN";

export type RequestStatus =
  | "REQUESTED"
  | "APPROVED"
  | "REJECTED"
  | "SCHEDULED"
  | "COLLECTED"
  | "AWAITING_PAYMENT"
  | "PAID"
  | "COMPLETED"
  | "CANCELLED";

export type PaymentState = "UNPAID" | "PENDING" | "PAID" | "FAILED";

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  avatar: string;
  address: string;
  city: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  pricePerKg: number;
  examples: string[];
  active: boolean;
  createdAt: string;
}

export interface Area {
  _id: string;
  name: string;
  city: string;
  description: string;
  active: boolean;
}

export interface RequestCategoryItem {
  _id: string;
  category: Category | string;
  name: string;
  unitPrice: number;
  estimatedWeight: number;
  actualWeight: number | null;
  description?: string;
  image?: string;
}

export interface CollectionRequest {
  _id: string;
  requestNumber: string;
  customer: User;
  categories: RequestCategoryItem[];
  estimatedTotalWeight: number;
  actualTotalWeight: number;
  estimatedFee: number;
  finalFee: number | null;
  pickupAddress: string;
  area?: Area;
  city: string;
  preferredDate: string;
  preferredTimeSlot: string;
  instructions: string;
  status: RequestStatus;
  paymentStatus: PaymentState;
  assignedOperator?: User | null;
  approvedAt?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  scheduledDate?: string;
  scheduledTimeSlot?: string;
  scheduledAt?: string;
  collectionProof?: string;
  collectionNotes?: string;
  collectedAt?: string;
  paidAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  request: CollectionRequest | string;
  customer: User | string;
  transactionId: string;
  amount: number;
  provider: string;
  method: string;
  status: "PENDING" | "PAID" | "FAILED" | "CANCELLED";
  paidAt?: string;
  verifiedAt?: string;
  createdAt: string;
}

export interface RecyclingRecord {
  _id: string;
  request: string;
  category: string;
  categoryName: string;
  collectedWeight: number;
  recyclableWeight: number;
  nonRecyclableWeight: number;
  center?: { _id: string; name: string; city: string } | null;
  notes: string;
  status: "PENDING" | "PROCESSED";
  processedAt?: string;
}

export interface RecyclingCenter {
  _id: string;
  name: string;
  address: string;
  city: string;
  active: boolean;
}

export interface AppNotification {
  _id: string;
  title: string;
  message: string;
  type: string;
  link: string;
  read: boolean;
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
  limit: number;
}

export interface AdminStats {
  summary: {
    totalCustomers: number;
    totalOperators: number;
    totalRequests: number;
    pendingRequests: number;
    scheduledPickups: number;
    completedRequests: number;
    totalWaste: number;
    totalRecycled: number;
    totalNonRecyclable: number;
    totalRevenue: number;
    totalPayments: number;
  };
  statusDistribution: { status: RequestStatus; count: number }[];
  monthlyRequests: { month: string; requests: number }[];
  monthlyRevenue: { month: string; revenue: number }[];
  categoryDistribution: { name: string; weight: number }[];
  recycledVsNonRecycled: { recycled: number; nonRecycled: number };
  areaStats: { area: string; city: string; requests: number; weight: number }[];
  centerPerformance: { center: string; recyclable: number; records: number }[];
}

export interface OperatorStats {
  summary: {
    totalAssigned: number;
    newAssigned: number;
    scheduled: number;
    collected: number;
    completed: number;
    collectedWeight: number;
    revenue: number;
  };
  statusDistribution: { status: RequestStatus; count: number }[];
  monthlyCollections: { month: string; weight: number; requests: number }[];
  categoryDistribution: { name: string; weight: number }[];
  recent: CollectionRequest[];
}

export interface CustomerStats {
  summary: {
    totalRequests: number;
    pending: number;
    scheduled: number;
    completed: number;
    awaitingPayment: number;
    totalWaste: number;
    totalEstimated: number;
    totalPaid: number;
    paidCount: number;
  };
  statusDistribution: { status: RequestStatus; count: number }[];
  recent: CollectionRequest[];
}
