export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  currency: string;
  created_at: string;
}

export interface Account {
  id: string;
  user_id: string;
  name: string;
  type: "checking" | "savings" | "cash" | "credit" | "investment" | "ewallet";
  balance: number;
  currency: string;
  icon: string;
  is_archived: boolean;
  created_at: string;
}

export interface Category {
  id: string;
  user_id: string | null;
  name: string;
  type: "income" | "expense";
  icon: string;
  color: string;
  parent_category_id: string | null;
  is_default: boolean;
}

export interface Transaction {
  id: string;
  user_id: string;
  account_id: string;
  to_account_id: string | null;
  category_id: string | null;
  type: "income" | "expense" | "transfer";
  amount: number;
  description: string | null;
  tags: string[];
  transaction_date: string;
  receipt_url: string | null;
  ai_categorized: boolean;
  created_at: string;
  categories?: Category;
  accounts?: Account;
}

export interface Budget {
  id: string;
  user_id: string;
  category_id: string | null;
  amount: number;
  period: "weekly" | "monthly" | "yearly";
  start_date: string;
  end_date: string | null;
  alert_threshold_percent: number;
  categories?: Category;
  spent?: number;
}

export interface Goal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null;
  icon: string;
  is_completed: boolean;
}

export interface RecurringTransaction {
  id: string;
  user_id: string;
  account_id: string;
  category_id: string | null;
  amount: number;
  type: "income" | "expense";
  description: string | null;
  frequency: "daily" | "weekly" | "biweekly" | "monthly" | "yearly";
  next_occurrence: string;
  end_date: string | null;
  is_active: boolean;
  categories?: Category;
  accounts?: Account;
}

export interface Bill {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  due_date: string;
  is_paid: boolean;
  recurrence: "one-time" | "weekly" | "monthly" | "yearly";
  category_id: string | null;
  reminder_days_before: number;
  categories?: Category;
}

export interface AiInsight {
  id: string;
  user_id: string;
  insight_type: "anomaly" | "trend" | "suggestion" | "alert";
  content: string;
  created_at: string;
  is_read: boolean;
}

export interface ChatMessage {
  id: string;
  user_id: string;
  role: "user" | "assistant";
  message: string;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
}
