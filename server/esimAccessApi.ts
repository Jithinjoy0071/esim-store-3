import { getApiConfig } from "./db";

const ESIM_ACCESS_BASE_URL = "https://api.esimaccess.com";

interface EsimAccessResponse<T = any> {
  code: string;
  message: string;
  data?: T;
}

interface BalanceData {
  balance: number;
  currency: string;
}

interface PackageData {
  packageCode: string;
  slug: string;
  name: string;
  country: string;
  countryCode: string;
  region?: string;
  dataAmount: number;
  validityDays: number;
  price: number;
  currency: string;
  speed?: string;
  network?: string;
  supportTopUpType?: boolean;
  imageUrl?: string;
}

interface OrderProfileRequest {
  packageCode: string;
  quantity: number;
  price?: number;
  amount?: number;
}

interface ProfileData {
  iccid: string;
  qrCode: string;
  activationCode: string;
  packageCode: string;
}

/**
 * Get eSIM Access API configuration
 */
async function getAccessCode(): Promise<string | undefined> {
  // First try environment variable, then database config
  const envAccessCode = process.env.ESIM_ACCESS_CODE;
  if (envAccessCode) return envAccessCode;
  
  const config = await getApiConfig("esim_access");
  return config?.accessCode || undefined;
}

/**
 * Make authenticated request to eSIM Access API
 */
async function makeRequest<T>(
  endpoint: string,
  method: "GET" | "POST" = "POST",
  body?: any
): Promise<EsimAccessResponse<T>> {
  const accessCode = await getAccessCode();
  
  if (!accessCode) {
    throw new Error("eSIM Access API not configured. Please add your AccessCode in admin settings.");
  }

  const url = `${ESIM_ACCESS_BASE_URL}${endpoint}`;
  
  const response = await fetch(url, {
    method,
    headers: {
      "RT-AccessCode": accessCode,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Query account balance
 */
export async function queryBalance(): Promise<BalanceData> {
  const response = await makeRequest<BalanceData>("/api/v1/open/balance/query");
  
  if (response.code !== "000000" || !response.data) {
    throw new Error(`Failed to query balance: ${response.message}`);
  }
  
  return response.data;
}

/**
 * Query all available data packages
 */
export async function queryPackages(country?: string): Promise<PackageData[]> {
  const endpoint = country 
    ? `/api/v1/open/package/list?country=${country}`
    : "/api/v1/open/package/list";
    
  const response = await makeRequest<PackageData[]>(endpoint, "GET");
  
  if (response.code !== "000000" || !response.data) {
    throw new Error(`Failed to query packages: ${response.message}`);
  }
  
  return response.data;
}

/**
 * Order eSIM profiles
 */
export async function orderProfiles(
  packageCode: string,
  quantity: number = 1
): Promise<ProfileData[]> {
  const response = await makeRequest<ProfileData[]>("/api/v1/open/esim/order", "POST", {
    packageCode,
    quantity,
  });
  
  if (response.code !== "000000" || !response.data) {
    throw new Error(`Failed to order profiles: ${response.message}`);
  }
  
  return response.data;
}

/**
 * Query eSIM profile status
 */
export async function queryProfile(iccid: string): Promise<any> {
  const response = await makeRequest("/api/v1/open/esim/query", "POST", {
    iccid,
  });
  
  if (response.code !== "000000" || !response.data) {
    throw new Error(`Failed to query profile: ${response.message}`);
  }
  
  return response.data;
}

/**
 * Top up an existing eSIM profile
 */
export async function topUpProfile(iccid: string, packageCode: string): Promise<any> {
  const response = await makeRequest("/api/v1/open/esim/topup", "POST", {
    iccid,
    packageCode,
  });
  
  if (response.code !== "000000") {
    throw new Error(`Failed to top up profile: ${response.message}`);
  }
  
  return response.data;
}

/**
 * Cancel an eSIM profile
 */
export async function cancelProfile(iccid: string): Promise<void> {
  const response = await makeRequest("/api/v1/open/esim/cancel", "POST", {
    iccid,
  });
  
  if (response.code !== "000000") {
    throw new Error(`Failed to cancel profile: ${response.message}`);
  }
}

/**
 * Suspend an eSIM profile
 */
export async function suspendProfile(iccid: string): Promise<void> {
  const response = await makeRequest("/api/v1/open/esim/suspend", "POST", {
    iccid,
  });
  
  if (response.code !== "000000") {
    throw new Error(`Failed to suspend profile: ${response.message}`);
  }
}

/**
 * Unsuspend an eSIM profile
 */
export async function unsuspendProfile(iccid: string): Promise<void> {
  const response = await makeRequest("/api/v1/open/esim/unsuspend", "POST", {
    iccid,
  });
  
  if (response.code !== "000000") {
    throw new Error(`Failed to unsuspend profile: ${response.message}`);
  }
}

