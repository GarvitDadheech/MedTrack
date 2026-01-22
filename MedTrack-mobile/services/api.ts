import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '@/constants/config';

const TOKEN_KEY = '@medtrack:token';

class ApiService {
  private baseURL: string;
  private authListeners: ((isAuthenticated: boolean) => void)[] = [];

  constructor() {
    this.baseURL = API_BASE_URL;
  }

  addAuthListener(listener: (isAuthenticated: boolean) => void) {
    this.authListeners.push(listener);
    return () => {
      this.authListeners = this.authListeners.filter((l) => l !== listener);
    };
  }

  private notifyAuthListeners(isAuthenticated: boolean) {
    this.authListeners.forEach((listener) => listener(isAuthenticated));
  }

  private async getToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(TOKEN_KEY);
    } catch (error) {
      return null;
    }
  }

  private async setToken(token: string): Promise<void> {
    try {
      await AsyncStorage.setItem(TOKEN_KEY, token);
      this.notifyAuthListeners(true);
    } catch (error) {
      // Silent fail
    }
  }

  async removeToken(): Promise<void> {
    try {
      await AsyncStorage.removeItem(TOKEN_KEY);
      this.notifyAuthListeners(false);
    } catch (error) {
      // Silent fail
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = await this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${this.baseURL}${endpoint}`, {
      ...options,
      headers: headers as HeadersInit,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({
        message: 'An error occurred',
      }));
      throw new Error(error.message || `HTTP error! status: ${response.status}`);
    }

    // Handle 204 No Content
    if (response.status === 204) {
      return {} as T;
    }

    return response.json();
  }

  // Authentication
  async googleLogin(idToken: string) {
    const response = await this.request<{
      success: boolean;
      data: {
        user: {
          id: string;
          email: string;
          name: string;
        };
        token: string;
      };
    }>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
    });

    if (response.success && response.data.token) {
      await this.setToken(response.data.token);
    }

    return response;
  }

  async getCurrentUser() {
    return this.request<{
      success: boolean;
      data: {
        id: string;
        email: string;
        name: string;
      };
    }>('/auth/me');
  }

  // Medicines
  async getMedicines() {
    return this.request<{
      success: boolean;
      data: {
        id: string;
        user_id: string;
        name: string;
        dosage: string;
        frequency: 'once_daily' | 'twice_daily' | 'custom';
        custom_times?: string[];
        start_date: string;
        duration_days: number;
        end_date: string;
        created_at: string;
        updated_at: string;
      }[];
    }>('/medicines');
  }

  async getMedicine(id: string) {
    return this.request<{
      success: boolean;
      data: {
        id: string;
        user_id: string;
        name: string;
        dosage: string;
        frequency: 'once_daily' | 'twice_daily' | 'custom';
        custom_times?: string[];
        start_date: string;
        duration_days: number;
        end_date: string;
        created_at: string;
        updated_at: string;
      };
    }>(`/medicines/${id}`);
  }

  async createMedicine(data: {
    name: string;
    dosage: string;
    frequency: 'once_daily' | 'twice_daily' | 'custom';
    custom_times?: string[];
    start_date: string;
    duration_days: number;
  }) {
    return this.request<{
      success: boolean;
      data: {
        id: string;
        user_id: string;
        name: string;
        dosage: string;
        frequency: 'once_daily' | 'twice_daily' | 'custom';
        custom_times?: string[];
        start_date: string;
        duration_days: number;
        end_date: string;
        created_at: string;
        updated_at: string;
      };
    }>('/medicines', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateMedicine(
    id: string,
    data: {
      name?: string;
      dosage?: string;
      frequency?: 'once_daily' | 'twice_daily' | 'custom';
      custom_times?: string[];
      start_date?: string;
      duration_days?: number;
    }
  ) {
    return this.request<{
      success: boolean;
      data: {
        id: string;
        user_id: string;
        name: string;
        dosage: string;
        frequency: 'once_daily' | 'twice_daily' | 'custom';
        custom_times?: string[];
        start_date: string;
        duration_days: number;
        end_date: string;
        created_at: string;
        updated_at: string;
      };
    }>(`/medicines/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteMedicine(id: string) {
    return this.request(`/medicines/${id}`, {
      method: 'DELETE',
    });
  }

  // Doses
  async logDose(medicine_id: string) {
    return this.request<{
      success: boolean;
      data: {
        id: string;
        user_id: string;
        medicine_id: string;
        scheduled_time: string;
        taken_at: string;
        status: 'taken';
        created_at: string;
        updated_at: string;
      };
    }>('/doses', {
      method: 'POST',
      body: JSON.stringify({ medicine_id }),
    });
  }

  async getDoseHistory(params?: {
    date?: string;
    medicine_id?: string;
    status?: 'taken' | 'missed' | 'pending';
  }) {
    const queryParams = new URLSearchParams();
    if (params?.date) queryParams.append('date', params.date);
    if (params?.medicine_id) queryParams.append('medicine_id', params.medicine_id);
    if (params?.status) queryParams.append('status', params.status);

    const query = queryParams.toString();
    return this.request<{
      success: boolean;
      data: {
        id: string;
        user_id: string;
        medicine_id: string;
        scheduled_time: string;
        taken_at?: string;
        status: 'taken' | 'missed' | 'pending';
        created_at: string;
        updated_at: string;
        medicine_name: string;
        dosage: string;
      }[];
    }>(`/doses${query ? `?${query}` : ''}`);
  }

  async getMissedDoses() {
    return this.request<{
      success: boolean;
      data: {
        id: string;
        user_id: string;
        medicine_id: string;
        scheduled_time: string;
        status: 'missed';
        created_at: string;
        updated_at: string;
        medicine_name: string;
        dosage: string;
      }[];
    }>('/doses/missed');
  }
}

export default new ApiService();
