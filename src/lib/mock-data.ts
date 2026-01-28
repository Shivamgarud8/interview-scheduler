import { Interview, Slot, Booking } from '@/types/interview';

export const mockInterview: Interview = {
  id: '1',
  title: 'Campus Recruitment Drive 2024',
  interviewDate: '2024-02-15',
  startTime: '09:00',
  endTime: '17:00',
  slotDuration: 30,
  panels: 4,
  breakDuration: 5,
  totalSlots: 16,
  isActive: true,
  createdAt: new Date().toISOString(),
};

const generateTimeSlot = (startHour: number, startMinute: number, duration: number): string => {
  const endMinute = startMinute + duration;
  const endHour = startHour + Math.floor(endMinute / 60);
  const adjustedEndMinute = endMinute % 60;
  
  const format = (h: number, m: number) => 
    `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  
  return `${format(startHour, startMinute)} - ${format(endHour, adjustedEndMinute)}`;
};

export const generateMockSlots = (): Slot[] => {
  const slots: Slot[] = [];
  let currentHour = 9;
  let currentMinute = 0;
  
  for (let i = 1; i <= 16; i++) {
    const timeSlot = generateTimeSlot(currentHour, currentMinute, 30);
    
    // Simulate some bookings
    const bookedCount = Math.floor(Math.random() * 5);
    const panels: { panel: string; isBooked: boolean; booking?: Booking }[] = ['A', 'B', 'C', 'D'].map((panel, idx) => ({
      panel,
      isBooked: idx < bookedCount,
      booking: idx < bookedCount ? {
        id: `booking-${i}-${panel}`,
        interviewId: '1',
        slotId: `slot-${i}`,
        panel,
        studentName: `Student ${i}${panel}`,
        studentEmail: `student${i}${panel.toLowerCase()}@email.com`,
        studentPhone: `+91 98765 ${String(i).padStart(2, '0')}${panel.charCodeAt(0)}`,
        isWalkin: false,
        bookingTime: new Date().toISOString(),
      } : undefined,
    }));
    
    slots.push({
      id: `slot-${i}`,
      interviewId: '1',
      groupNumber: i,
      timeSlot,
      totalSeats: 4,
      bookedSeats: bookedCount,
      availableSeats: 4 - bookedCount,
      panels,
    });
    
    // Add break and move to next slot
    currentMinute += 35; // 30 min slot + 5 min break
    if (currentMinute >= 60) {
      currentHour += Math.floor(currentMinute / 60);
      currentMinute = currentMinute % 60;
    }
  }
  
  return slots;
};

export const mockBookings: Booking[] = [
  {
    id: 'walkin-1',
    interviewId: '1',
    slotId: null,
    panel: '-',
    studentName: 'Walk-in Candidate 1',
    studentEmail: 'walkin1@email.com',
    studentPhone: '+91 98765 00001',
    isWalkin: true,
    bookingTime: new Date().toISOString(),
  },
];
