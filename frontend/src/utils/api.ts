const BASE_URL = 'http://10.0.2.2:8080/api/v1';

export interface ApiResponse<T> {
  status: number;
  message: string;
  data: T;
}

export interface ProfileInfo {
  profileId: number;
  name: string;
  birthDate: string; // yyyy-MM-dd
  gender: 'MALE' | 'FEMALE' | null;
  developmentLevel: number | null;
  lastSelectedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export async function fetchProfileInfo(profileId: number, accessToken?: string): Promise<ProfileInfo> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch(`${BASE_URL}/profiles/${profileId}`, {
    headers,
  });
  
  const json: ApiResponse<ProfileInfo> = await response.json();
  
  if (json.status !== 200) {
    throw new Error(json.message || 'Failed to fetch profile info');
  }
  
  return json.data;
}
