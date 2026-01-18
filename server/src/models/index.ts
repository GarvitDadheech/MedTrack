export interface User {
  id: string;
  google_id: string;
  email: string;
  name: string;
  created_at: Date;
  updated_at: Date;
}

export interface Medicine {
  id: string;
  user_id: string;
  name: string;
  dosage: string;
  frequency: 'once_daily' | 'twice_daily' | 'custom';
  custom_times?: string[]; // Array of time strings in HH:mm format
  start_date: Date;
  duration_days: number;
  end_date: Date;
  created_at: Date;
  updated_at: Date;
}

export interface DoseLog {
  id: string;
  user_id: string;
  medicine_id: string;
  scheduled_time: Date;
  taken_at?: Date;
  status: 'taken' | 'missed' | 'pending';
  created_at: Date;
  updated_at: Date;
}
