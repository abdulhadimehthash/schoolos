export type TabRoute = 'home' | 'money' | 'campus' | 'hostel' | 'profile';

export type FeatureRoute =
  | 'wallet'
  | 'split-bill'
  | 'savings'
  | 'borrow'
  | 'group-funds'
  | 'findit'
  | 'mess-menu'
  | 'complaints'
  | 'roommates';

export interface StudentProfile {
  id: string;
  name: string;
  grade: string;
  stream: string;
  residence: 'Hostel' | 'Day Scholar';
  room: string;
  school: string;
}

export interface Friend {
  id: string;
  name: string;
  tag?: string;
  isRoommate?: boolean;
}

export type WalletCategory =
  | 'Food'
  | 'Transportation'
  | 'Stationery'
  | 'School'
  | 'Entertainment'
  | 'Mobile recharge'
  | 'Hostel'
  | 'Other';

export interface WalletTransaction {
  id: string;
  type: 'income' | 'expense';
  title: string;
  amountPaise: number;
  category: WalletCategory;
  date: string; // YYYY-MM-DD
  note?: string;
  linkedId?: string; // prevents duplicate wallet entries from settlements/funds
  createdAt: string;
}

export type SplitMode = 'equal' | 'custom' | 'percent';

export interface SplitShare {
  participantId: string;
  amountPaise: number;
  percent?: number;
}

export interface SplitExpense {
  id: string;
  groupId: string;
  title: string;
  amountPaise: number;
  paidById: string;
  splitMode: SplitMode;
  shares: SplitShare[];
  date: string;
  note?: string;
  createdAt: string;
}

export interface SettlementRecord {
  id: string;
  groupId: string;
  fromId: string;
  toId: string;
  amountPaise: number;
  date: string;
  loggedToWallet?: boolean;
  createdAt: string;
}

export interface SplitGroup {
  id: string;
  name: string;
  kind: 'split' | 'roommates';
  participantIds: string[];
  createdAt: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetPaise: number;
  savedPaise: number;
  targetDate?: string;
  completed: boolean;
  createdAt: string;
}

export interface BorrowRecord {
  id: string;
  direction: 'borrowed' | 'lent';
  kind: 'money' | 'item';
  friendId: string;
  amountPaise?: number;
  repaidPaise?: number;
  itemName?: string;
  date: string;
  dueDate: string;
  notes?: string;
  returned: boolean;
  returnedDate?: string;
  createdAt: string;
}

export interface GroupFundMember {
  friendId: string;
  expectedPaise: number;
}

export interface GroupFundContribution {
  id: string;
  fundId: string;
  friendId: string;
  amountPaise: number;
  date: string;
  note?: string;
  loggedToWallet?: boolean;
  createdAt: string;
}

export interface GroupFundExpense {
  id: string;
  fundId: string;
  description: string;
  amountPaise: number;
  date: string;
  createdAt: string;
}

export interface GroupFund {
  id: string;
  name: string;
  description: string;
  targetPaise?: number;
  expectedPerMemberPaise: number;
  memberIds: string[];
  createdAt: string;
}

export type FindItCategory = 'Electronics' | 'Books & Notes' | 'ID & Cards' | 'Stationery' | 'Accessories' | 'Other';

export type FindItStage =
  | 'reported'
  | 'found'
  | 'verified'
  | 'handed_to_staff'
  | 'owner_confirmed'
  | 'resolved';

export interface FindItItem {
  id: string;
  type: 'lost' | 'found';
  name: string;
  category: FindItCategory;
  location: string;
  date: string;
  rewardPaise: number;
  description: string;
  privateDetails?: string;
  imageDataUrl?: string;
  stage: FindItStage;
  reportedBy: string;
  finderName?: string;
  createdAt: string;
}

export type MessDay = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
export type MessMealType = 'Breakfast' | 'Lunch' | 'Evening snacks' | 'Dinner';
export type MessFeedbackCategory = 'taste' | 'quality' | 'quantity' | 'hygiene' | 'variety';

export interface MessDayMenu {
  day: MessDay;
  meals: Record<MessMealType, string[]>;
}

export interface MessFeedback {
  id: string;
  date: string;
  day: MessDay;
  meal: MessMealType;
  foodItem: string;
  rating: number; // 1-5
  category: MessFeedbackCategory;
  comment: string;
  createdAt: string;
}

export type ComplaintCategory =
  | 'Water supply'
  | 'Electricity'
  | 'Bathroom'
  | 'Cleanliness'
  | 'Wi-Fi'
  | 'Room maintenance'
  | 'Food and mess'
  | 'Other';

export type ComplaintUrgency = 'Low' | 'Medium' | 'High';
export type ComplaintStatus = 'Submitted' | 'In Progress' | 'Resolved';

export interface HostelComplaint {
  id: string;
  category: ComplaintCategory;
  title: string;
  description: string;
  location: string;
  urgency: ComplaintUrgency;
  status: ComplaintStatus;
  imageDataUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  subtitle: string;
  feature: FeatureRoute;
  read: boolean;
  createdAt: string;
}

export interface SchoolOSStore {
  version: number;
  profile: StudentProfile;
  friends: Friend[];
  walletTransactions: WalletTransaction[];
  splitGroups: SplitGroup[];
  splitExpenses: SplitExpense[];
  settlements: SettlementRecord[];
  savingsGoals: SavingsGoal[];
  borrowRecords: BorrowRecord[];
  groupFunds: GroupFund[];
  fundContributions: GroupFundContribution[];
  fundExpenses: GroupFundExpense[];
  findItItems: FindItItem[];
  messMenu: MessDayMenu[];
  messFeedback: MessFeedback[];
  complaints: HostelComplaint[];
  notifications: AppNotification[];
}
