import { Config } from "./config.js";

export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

export interface PaginatedData<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export class ApiClient {
  private baseUrl: string;
  private adminKey: string;

  constructor(config: Config) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, "");
    this.adminKey = config.adminKey;
  }

  private async request<T>(path: string, options?: RequestInit): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const res = await fetch(url, {
      ...options,
      headers: {
        "x-api-key": this.adminKey,
        "Content-Type": "application/json",
        ...options?.headers,
      },
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`API error ${res.status}: ${text || res.statusText}`);
    }

    const json = await res.json() as ApiResponse<T>;
    if (json.code !== 0) {
      throw new Error(`API error: ${json.message}`);
    }
    return json.data;
  }

  // --- Subscriptions ---

  async listAllSubscriptions(params?: Record<string, string>): Promise<PaginatedData<AdminSubscription>> {
    const allItems: AdminSubscription[] = [];
    let page = 1;
    const pageSize = 100;

    while (true) {
      const qs = new URLSearchParams({
        page: String(page),
        page_size: String(pageSize),
        ...params,
      });
      const data = await this.request<PaginatedData<AdminSubscription>>(
        `/api/v1/admin/subscriptions?${qs}`
      );
      allItems.push(...data.items);
      if (page >= data.pages) break;
      page++;
    }

    return {
      items: allItems,
      total: allItems.length,
      page: 1,
      page_size: allItems.length,
      pages: 1,
    };
  }

  async getSubscriptionProgress(id: number): Promise<SubscriptionProgressInfo> {
    return this.request<SubscriptionProgressInfo>(
      `/api/v1/admin/subscriptions/${id}/progress`
    );
  }

  // --- Accounts ---

  async listAllAccounts(params?: Record<string, string>): Promise<PaginatedData<AdminAccount>> {
    const allItems: AdminAccount[] = [];
    let page = 1;
    const pageSize = 1000;

    while (true) {
      const qs = new URLSearchParams({
        page: String(page),
        page_size: String(pageSize),
        ...params,
      });
      const data = await this.request<PaginatedData<AdminAccount>>(
        `/api/v1/admin/accounts?${qs}`
      );
      allItems.push(...data.items);
      if (page >= data.pages) break;
      page++;
    }

    return {
      items: allItems,
      total: allItems.length,
      page: 1,
      page_size: allItems.length,
      pages: 1,
    };
  }

  async getAccountUsage(id: number, source?: "active" | "passive"): Promise<AccountUsageInfo> {
    const qs = source ? `?source=${source}` : "";
    return this.request<AccountUsageInfo>(
      `/api/v1/admin/accounts/${id}/usage${qs}`
    );
  }
}

// --- Types ---

export interface AdminSubscription {
  id: number;
  user_id: number;
  group_id: number;
  starts_at: string;
  expires_at: string;
  status: string;
  daily_window_start: string;
  weekly_window_start: string;
  monthly_window_start: string;
  daily_usage_usd: number;
  weekly_usage_usd: number;
  monthly_usage_usd: number;
  created_at: string;
  updated_at: string;
  user?: { id: number; email?: string; username?: string } | null;
  group?: { id: number; name?: string } | null;
  assigned_by?: number;
  assigned_at?: string;
  notes?: string;
}

export interface SubscriptionProgressInfo {
  subscription: AdminSubscription;
  progress: {
    id: number;
    group_name: string;
    expires_at: string;
    expires_in_days: number;
    daily: UsageWindowProgress;
    weekly: UsageWindowProgress;
    monthly: UsageWindowProgress;
  };
}

export interface UsageWindowProgress {
  limit_usd: number;
  used_usd: number;
  remaining_usd: number;
  percentage: number;
  window_start: string;
  resets_at: string;
  resets_in_seconds: number;
}

export interface AdminAccount {
  id: number;
  name: string;
  platform: string;
  type: string;
  status: string;
  schedulable: boolean;
  concurrency: number;
  notes?: string | null;
  error_message?: string;
  last_used_at?: string | null;
  current_concurrency?: number;
  current_window_cost?: number;
  active_sessions?: number;
  current_rpm?: number;
  account_groups?: { group_id: number; priority: number }[];
  groups?: { id: number; name: string }[];
}

export interface AccountUsageInfo {
  source: string;
  updated_at: string;
  five_hour?: UsageProgress;
  seven_day?: UsageProgress;
  seven_day_sonnet?: UsageProgress;
  seven_day_fable?: UsageProgress;
  subscription_tier?: string;
  subscription_tier_raw?: string;
  is_forbidden?: boolean;
  gemini_shared_daily?: UsageProgress;
  gemini_pro_daily?: UsageProgress;
  gemini_flash_daily?: UsageProgress;
  antigravity_quota?: Record<string, { utilization: number; reset_time: string }>;
}

export interface UsageProgress {
  utilization: number;
  resets_at: string;
  remaining_seconds: number;
  used_requests?: number;
  limit_requests?: number;
}
