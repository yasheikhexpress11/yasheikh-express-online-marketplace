export interface Listing {
  id: string;
  category: string;
  title: string;
  price: string;
  location: string;
  description: string;
  photos: string[];
  lat?: number;
  lng?: number;
  brand?: string;
  sizes?: string[];
  colors?: string[];
  assignedAgentUid?: string;
  assignedAgentName?: string;
  featured?: boolean;
  videoUrl?: string;
  titleVerified?: boolean;
  titleDocSummary?: string;
  renewedAt?: string;
  expiryDays?: number;
  sold: boolean;
  createdAt: string;
  createdByUid?: string;
  postedByRole?: 'Admin' | 'Agent';
}

export interface UserRegistration {
  id: string;
  uid?: string;
  provider: string;
  name: string;
  phone: string;
  email: string;
  status: 'Pending' | 'Accepted' | 'Rejected';
  time: string;
}

export interface PaymentNotice {
  id: string;
  uid?: string;
  type: string;
  payer: string;
  amount: string;
  receipt: string;
  receiptUrl?: string;
  receiptData?: string;
  receiptMime?: string;
  status?: 'Pending' | 'Verified' | 'Rejected';
  targetTotal?: number;
  paidAmount?: number;
  gateway?: 'Manual' | 'Paystack' | 'Flutterwave';
  reference?: string;
  time: string;
}

export interface AgentApplication {
  id: string;
  uid?: string;
  name: string;
  phone: string;
  area: string;
  notes: string;
  photoUrl?: string;
  kycIdType?: string;
  kycDocName?: string;
  kycDocUrl?: string;
  kycDocData?: string;
  kycStatus?: 'Not Submitted' | 'Pending' | 'Verified' | 'Rejected';
  verifiedBadge?: boolean;
  status: 'Pending' | 'Accepted' | 'Rejected';
  time: string;
}

export interface InspectionBooking {
  id: string;
  listingId: string;
  listingTitle: string;
  listingLocation: string;
  agentUid?: string;
  agentName?: string;
  uid: string;
  buyerName: string;
  buyerPhone: string;
  preferredDate: string;
  preferredTime: string;
  note: string;
  status: 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';
  time: string;
}

export interface ChatMessage {
  id?: string;
  sessionUid?: string;
  authorUid?: string;
  sender: string;
  text: string;
  time: string;
}

export interface TokenLogItem {
  id?: string;
  num: string;
  time: string;
}

export interface FavoriteRecord {
  id: string;
  uid?: string;
  listingId: string;
  title: string;
  price: string;
  category: string;
  location: string;
  time: string;
}

export interface InquiryRecord {
  id: string;
  uid?: string;
  listingId: string;
  listingTitle: string;
  listingPrice: string;
  selectedVariant?: string;
  channel: 'WhatsApp' | 'Admin Chat' | 'Form';
  note: string;
  assignedAgentUid?: string;
  status: 'Open' | 'Responded' | 'Closed';
  time: string;
}

export interface AgentChatMessage {
  id: string;
  agentUid: string;
  clientUid: string;
  listingId: string;
  listingTitle: string;
  senderRole: 'Client' | 'Agent' | 'Admin';
  senderName: string;
  text: string;
  time: string;
}

export interface AgentActivityRecord {
  id: string;
  agentUid: string;
  agentName: string;
  action: string;
  summary: string;
  listingId?: string;
  time: string;
}

export interface ListingReview {
  id: string;
  listingId: string;
  listingTitle: string;
  agentUid?: string;
  uid: string;
  authorName: string;
  rating: number;
  comment: string;
  time: string;
}

export interface ListingReport {
  id: string;
  listingId: string;
  listingTitle: string;
  uid: string;
  reporterName: string;
  reason: string;
  details: string;
  status: 'Open' | 'Dismissed' | 'Resolved';
  time: string;
}

export interface TokenWallet {
  id: string;
  uid: string;
  userName: string;
  userEmail: string;
  balance: number;
  totalIssued: number;
  totalSpent: number;
  time: string;
}

export interface TokenLedgerEntry {
  id: string;
  uid: string;
  userName: string;
  userEmail: string;
  type: 'Issue' | 'Bonus' | 'Debit';
  amount: number;
  unitPriceNgn: number;
  note: string;
  issuedByUid: string;
  time: string;
}

export interface RentReminder {
  id: string;
  uid: string;
  tenantName: string;
  tenantPhone: string;
  tenantEmail?: string;
  propertyTitle: string;
  amountNgn: number;
  cycle: 'Monthly' | 'Annual';
  nextDueDate: string;
  paid?: boolean;
  lastRemindedAt?: string;
  note: string;
  time: string;
}

export interface AppNotification {
  id: string;
  targetUid: string;
  targetEmail?: string;
  targetRole: 'Admin' | 'Agent' | 'User';
  category: 'alert' | 'payment' | 'agent' | 'chat' | 'rent' | 'inspection' | 'token';
  title: string;
  body: string;
  read: boolean;
  time: string;
}

export type TitleDocType =
  | 'Certificate of Occupancy (C of O)'
  | 'Right of Occupancy (R of O)'
  | 'Deed of Assignment'
  | 'Survey Plan'
  | 'Allocation Letter'
  | 'Building Approval'
  | 'Vehicle Papers / Customs'
  | 'Other Legal Document';

export interface ListingDocument {
  id: string;
  listingId: string;
  listingTitle: string;
  docType: TitleDocType;
  refNumber: string;
  issuingAuthority: string;
  fileName: string;
  fileUrl?: string;
  fileData?: string;
  fileMime?: string;
  uploadedByUid: string;
  uploadedByRole: 'Admin' | 'Agent';
  status: 'Pending' | 'Verified' | 'Rejected';
  reviewNote: string;
  time: string;
}

export interface PriceOffer {
  id: string;
  listingId: string;
  listingTitle: string;
  listingPrice: string;
  listingLocation: string;
  agentUid?: string;
  agentName?: string;
  buyerUid: string;
  buyerName: string;
  buyerPhone: string;
  offerAmountNgn: number;
  counterAmountNgn?: number;
  paymentPlan: 'Outright' | 'Installment' | 'Rent';
  note: string;
  responseNote?: string;
  status: 'Pending' | 'Countered' | 'Accepted' | 'Rejected' | 'Withdrawn';
  time: string;
}

export type AgreementTemplateType =
  | 'Tenancy / Lease Agreement'
  | 'Land / Property Sale Agreement'
  | 'Payment Handover & 1% Fee Receipt';

export interface AgreementRecord {
  id: string;
  templateType: AgreementTemplateType;
  refCode: string;
  listingId?: string;
  propertyTitle: string;
  propertyLocation: string;
  sellerName: string;
  sellerPhone: string;
  buyerName: string;
  buyerPhone: string;
  grossAmountNgn: number;
  commissionRatePct: number;
  commissionAmountNgn: number;
  paidAmountNgn: number;
  cautionFeeNgn?: number;
  startDate: string;
  endDate?: string;
  rentCycle?: 'Monthly' | 'Annual';
  titleRef?: string;
  terms: string;
  createdByUid: string;
  createdByRole: 'Admin' | 'Agent';
  time: string;
}

export interface CommissionPayout {
  id: string;
  agentUid: string;
  agentName: string;
  amountNgn: number;
  method: string;
  accountInfo: string;
  reference: string;
  note: string;
  status: 'Pending' | 'Paid';
  recordedByUid: string;
  time: string;
}

export interface OwnerSubmission {
  id: string;
  ownerUid: string;
  ownerName: string;
  ownerPhone: string;
  category: string;
  title: string;
  price: string;
  location: string;
  description: string;
  titleNote: string;
  photos: string[];
  status: 'Pending' | 'Approved' | 'Rejected';
  adminNote: string;
  time: string;
}

export type DealMilestoneStage =
  | 'Offer Accepted'
  | 'Deposit Paid'
  | 'Title Verified'
  | 'Keys/Deed Handed Over'
  | 'Completed';

export interface DealMilestone {
  id: string;
  listingId?: string;
  listingTitle: string;
  buyerUid: string;
  buyerName: string;
  buyerPhone: string;
  agentUid?: string;
  agentName?: string;
  agreedAmountNgn: number;
  stage: DealMilestoneStage;
  note: string;
  time: string;
}

export interface DisputeTicket {
  id: string;
  dealId?: string;
  listingTitle: string;
  openedByUid: string;
  openedByName: string;
  openedByPhone: string;
  reason: string;
  details: string;
  status: 'Open' | 'Under Review' | 'Resolved';
  resolutionNote: string;
  time: string;
}

export interface ReferralRecord {
  id: string;
  referralCode: string;
  referrerUid: string;
  referrerName: string;
  referredUid: string;
  referredName: string;
  status: 'Joined' | 'Deal Closed';
  rewardTokens: number;
  rewarded: boolean;
  time: string;
}

