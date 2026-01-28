export interface Interview {
  id: string;
  title: string;
  interviewDate: string;
  startTime: string;
  endTime: string;
  slotDuration: number;
  panels: number;
  breakDuration: number;
  totalSlots: number;
  isActive: boolean;
  createdAt: string;
}

export interface Slot {
  id: string;
  interviewId: string;
  groupNumber: number;
  timeSlot: string;
  totalSeats: number;
  bookedSeats: number;
  availableSeats: number;
  panels: PanelSeat[];
}

export interface PanelSeat {
  panel: string;
  isBooked: boolean;
  booking?: Booking;
}

export interface Booking {
  id: string;
  interviewId: string;
  slotId: string | null;
  panel: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  isWalkin: boolean;
  bookingTime: string;
}

export interface SlotFilter {
  type: 'all' | 'available' | 'morning' | 'afternoon';
}

export interface BookingFormData {
  studentName: string;
  studentEmail: string;
  studentPhone: string;
}

export interface InterviewFormData {
  title: string;
  interviewDate: string;
  startTime: string;
  endTime: string;
  slotDuration: number;
  panels: number;
  breakDuration: number;
}
