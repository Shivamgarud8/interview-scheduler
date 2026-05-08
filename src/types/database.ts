// Database types matching the Supabase schema

export type AppRole = 'admin' | 'user';
export type AwardType = 'excellent' | 'very_good' | 'good' | 'average' | 'poor';
export type BookingStatus = 'pending' | 'done' | 'absent';
export type BatchType = 'full_stack' | 'mca' | 'data_science' | 'startup_classic';

export const BATCH_LABELS: Record<BatchType, string> = {
  full_stack: 'Full Stack',
  mca: 'MCA',
  data_science: 'Data Science',
  startup_classic: 'Startup Classic',
};

export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
  created_at: string;
}

export interface Profile {
  id: string;
  user_id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface Interview {
  id: string;
  title: string;
  interview_date: string;
  start_time: string;
  end_time: string;
  slot_duration: number;
  break_duration: number;
  panels: number;
  total_slots: number;
  is_active: boolean;
  batch: BatchType | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Slot {
  id: string;
  interview_id: string;
  group_number: number;
  panel: string;
  time_slot: string;
  start_time: string;
  end_time: string;
  is_booked: boolean;
  created_at: string;
}

export interface Slot {
  id: string;
  interview_id: string;
  group_number: number;
  panel: string;
  time_slot: string;
  start_time: string;
  end_time: string;
  is_booked: boolean;
  created_at: string;
}

export interface Booking {
  id: string;
  interview_id: string;
  slot_id: string | null;
  student_name: string;
  student_email: string;
  student_phone: string;
  panel: string | null;
  group_number: number | null;
  is_walkin: boolean;
  status: BookingStatus;
  booking_time: string;
  created_at: string;
}

export interface Evaluation {
  id: string;
  booking_id: string;
  award: AwardType;
  communication_skills: number;
  technical_knowledge: number;
  problem_solving: number;
  attitude_behavior: number;
  confidence_body_language: number;
  total_score: number;
  evaluated_by: string | null;
  evaluated_at: string;
  feedback: string | null;
}

export interface Certification {
  id: string;
  booking_id: string;
  certificate_url: string | null;
  sent_at: string | null;
  is_sent: boolean;
  is_scheduled: boolean;
  scheduled_time: string | null;
  created_at: string;
}

// Extended types with relations
export interface BookingWithEvaluation extends Booking {
  evaluation?: Evaluation | null;
  certification?: Certification | null;
  slot?: Slot | null;
}

export interface SlotWithBooking extends Slot {
  booking?: Booking | null;
}

// Form data types
export interface InterviewFormData {
  title: string;
  interview_date: string;
  start_time: string;
  end_time: string;
  slot_duration: number;
  break_duration: number;
  panels: number;
}

export interface BookingFormData {
  student_name: string;
  student_email: string;
  student_phone: string;
}

export interface EvaluationFormData {
  award: AwardType;
  communication_skills: number;
  technical_knowledge: number;
  problem_solving: number;
  attitude_behavior: number;
  confidence_body_language: number;
  feedback: string;
}

export const AWARD_LABELS: Record<AwardType, string> = {
  excellent: 'Excellent',
  very_good: 'Very Good',
  good: 'Good',
  average: 'Average',
  poor: 'Poor',
};

export const SKILL_LABELS = [
  { key: 'communication_skills', label: 'Communication Skills' },
  { key: 'technical_knowledge', label: 'Technical / Job Knowledge' },
  { key: 'problem_solving', label: 'Problem-Solving Ability' },
  { key: 'attitude_behavior', label: 'Positive Attitude & Professional Behavior' },
  { key: 'confidence_body_language', label: 'Confidence & Body Language' },
] as const;

// Rearrangement preview type
export interface SlotChange {
  bookingId: string;
  studentName: string;
  studentEmail: string;
  oldSlotLabel: string;
  newSlotLabel: string;
  oldTime: string;
  newTime: string;
  newSlotId: string;
  newGroupNumber: number;
  newPanel: string;
}
