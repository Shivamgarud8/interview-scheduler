import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Interview, Slot, BookingWithEvaluation, InterviewFormData } from '@/types/database';
import { toast } from '@/hooks/use-toast';

export const useInterviews = () => {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [activeInterview, setActiveInterview] = useState<Interview | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchInterviews = useCallback(async () => {
    const { data, error } = await supabase
      .from('interviews')
      .select('*')
      .order('created_at', { ascending: false }) as { data: Interview[] | null; error: any };

    if (error) {
      console.error('Error fetching interviews:', error);
      return;
    }

    setInterviews(data || []);
    // Set first active interview as default selection
    const active = data?.find(i => i.is_active) || data?.[0] || null;
    setActiveInterview(active);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchInterviews();
  }, [fetchInterviews]);

  const createInterview = async (formData: InterviewFormData) => {
    // Generate slots based on configuration
    const slots = generateSlots(formData);
    
    // Create interview (no longer deactivating others — multiple interviews supported)
    const { data: interview, error: interviewError } = await supabase
      .from('interviews')
      .insert({
        title: formData.title,
        interview_date: formData.interview_date,
        start_time: formData.start_time,
        end_time: formData.end_time,
        slot_duration: formData.slot_duration,
        break_duration: formData.break_duration,
        panels: formData.panels,
        total_slots: slots.length,
        is_active: true,
        batch: formData.batch,
      } as any)
      .select()
      .single() as { data: Interview | null; error: any };

    if (interviewError || !interview) {
      toast({
        title: 'Error',
        description: 'Failed to create interview',
        variant: 'destructive',
      });
      return null;
    }

    // Create slots
    const slotsWithInterview = slots.map(slot => ({
      ...slot,
      interview_id: interview.id,
    }));

    const { error: slotsError } = await supabase
      .from('slots')
      .insert(slotsWithInterview as any);

    if (slotsError) {
      console.error('Error creating slots:', slotsError);
      toast({
        title: 'Error',
        description: 'Failed to create interview slots',
        variant: 'destructive',
      });
      return null;
    }

    await fetchInterviews();
    // Set the newly created interview as active selection
    setActiveInterview(interview);
    toast({
      title: 'Success! 🎉',
      description: `Interview "${formData.title}" created with ${slots.length} slots.`,
    });

    return interview;
  };

  const selectInterview = (interview: Interview) => {
    setActiveInterview(interview);
  };

  const deleteInterview = async (interviewId: string) => {
    // Delete in order: certifications → evaluations → bookings → slots → interview
    const { data: interviewBookings } = await supabase
      .from('bookings')
      .select('id')
      .eq('interview_id', interviewId) as { data: { id: string }[] | null };

    if (interviewBookings?.length) {
      const bookingIds = interviewBookings.map(b => b.id);
      await supabase.from('certifications').delete().in('booking_id', bookingIds);
      await supabase.from('evaluations').delete().in('booking_id', bookingIds);
    }

    await supabase.from('bookings').delete().eq('interview_id', interviewId);
    await supabase.from('slots').delete().eq('interview_id', interviewId);
    await supabase.from('interviews').delete().eq('id', interviewId);

    await fetchInterviews();
    toast({
      title: 'Interview Deleted',
      description: 'The interview and all related data have been removed.',
    });
    return true;
  };

  const resetAll = async () => {
    const { error: bookingsError } = await supabase.from('bookings').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    const { error: slotsError } = await supabase.from('slots').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    const { error: interviewsError } = await supabase.from('interviews').delete().neq('id', '00000000-0000-0000-0000-000000000000');

    if (bookingsError || slotsError || interviewsError) {
      toast({
        title: 'Error',
        description: 'Failed to reset system',
        variant: 'destructive',
      });
      return false;
    }

    await fetchInterviews();
    toast({
      title: 'System Reset',
      description: 'All data has been cleared.',
    });
    return true;
  };

  return {
    interviews,
    activeInterview,
    isLoading,
    createInterview,
    selectInterview,
    deleteInterview,
    resetAll,
    refetch: fetchInterviews,
  };
};

export const useSlots = (interviewId: string | null) => {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSlots = useCallback(async () => {
    if (!interviewId) {
      setSlots([]);
      setIsLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('slots')
      .select('*')
      .eq('interview_id', interviewId)
      .order('group_number', { ascending: true })
      .order('panel', { ascending: true }) as { data: Slot[] | null; error: any };

    if (error) {
      console.error('Error fetching slots:', error);
      return;
    }

    setSlots(data || []);
    setIsLoading(false);
  }, [interviewId]);

  useEffect(() => {
    fetchSlots();

    if (interviewId) {
      const channel = supabase
        .channel(`slots-changes-${interviewId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'slots',
            filter: `interview_id=eq.${interviewId}`,
          },
          () => fetchSlots()
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [interviewId, fetchSlots]);

  return { slots, isLoading, refetch: fetchSlots };
};

export const useBookings = (interviewId: string | null) => {
  const [bookings, setBookings] = useState<BookingWithEvaluation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchBookings = useCallback(async () => {
    if (!interviewId) {
      setBookings([]);
      setIsLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('bookings')
      .select(`
        *,
        slot:slots(*),
        evaluation:evaluations(*),
        certification:certifications(*)
      `)
      .eq('interview_id', interviewId)
      .order('group_number', { ascending: true })
      .order('panel', { ascending: true }) as { data: any[] | null; error: any };

    if (error) {
      console.error('Error fetching bookings:', error);
      return;
    }

    const transformedData = (data || []).map(booking => ({
      ...booking,
      evaluation: Array.isArray(booking.evaluation) ? booking.evaluation[0] : booking.evaluation,
      certification: Array.isArray(booking.certification) ? booking.certification[0] : booking.certification,
      slot: Array.isArray(booking.slot) ? booking.slot[0] : booking.slot,
    })) as BookingWithEvaluation[];

    setBookings(transformedData);
    setIsLoading(false);
  }, [interviewId]);

  useEffect(() => {
    fetchBookings();

    if (interviewId) {
      const channel = supabase
        .channel(`bookings-changes-${interviewId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'bookings',
            filter: `interview_id=eq.${interviewId}`,
          },
          () => fetchBookings()
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [interviewId, fetchBookings]);

  return { bookings, isLoading, refetch: fetchBookings };
};

// Fetch all active interviews (for student selection)
export const useActiveInterviews = () => {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data, error } = await supabase
        .from('interviews')
        .select('*')
        .eq('is_active', true)
        .order('interview_date', { ascending: true })
        .order('start_time', { ascending: true }) as { data: Interview[] | null; error: any };

      if (error) {
        console.error('Error fetching active interviews:', error);
      }
      setInterviews(data || []);
      setIsLoading(false);
    };
    fetch();
  }, []);

  return { interviews, isLoading };
};

// Helper function to generate slots
function generateSlots(formData: InterviewFormData): Omit<Slot, 'id' | 'interview_id' | 'created_at'>[] {
  const slots: Omit<Slot, 'id' | 'interview_id' | 'created_at'>[] = [];
  const panels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].slice(0, formData.panels);
  
  const [startHour, startMin] = formData.start_time.split(':').map(Number);
  const [endHour, endMin] = formData.end_time.split(':').map(Number);
  
  let currentTime = startHour * 60 + startMin;
  const endTime = endHour * 60 + endMin;
  let groupNumber = 1;

  while (currentTime + formData.slot_duration <= endTime) {
    const slotStartHour = Math.floor(currentTime / 60);
    const slotStartMin = currentTime % 60;
    const slotEndTime = currentTime + formData.slot_duration;
    const slotEndHour = Math.floor(slotEndTime / 60);
    const slotEndMin = slotEndTime % 60;

    const startTimeStr = `${slotStartHour.toString().padStart(2, '0')}:${slotStartMin.toString().padStart(2, '0')}`;
    const endTimeStr = `${slotEndHour.toString().padStart(2, '0')}:${slotEndMin.toString().padStart(2, '0')}`;
    const timeSlot = `${startTimeStr} - ${endTimeStr}`;

    for (const panel of panels) {
      slots.push({
        group_number: groupNumber,
        panel,
        time_slot: timeSlot,
        start_time: startTimeStr,
        end_time: endTimeStr,
        is_booked: false,
      });
    }

    currentTime = slotEndTime + formData.break_duration;
    groupNumber++;
  }

  return slots;
}
