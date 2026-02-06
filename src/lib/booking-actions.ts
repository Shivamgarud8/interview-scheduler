import { supabase } from '@/integrations/supabase/client';
import type { BookingFormData, Slot, EvaluationFormData, Interview } from '@/types/database';
import { toast } from '@/hooks/use-toast';

// Helper to send emails via edge function
const sendEmail = async (
  to: string,
  subject: string,
  type: 'booking_confirmation' | 'walkin_confirmation' | 'certificate',
  data: Record<string, any>
) => {
  try {
    const response = await supabase.functions.invoke('send-email', {
      body: { to, subject, type, data },
    });
    if (response.error) {
      console.error('Email send error:', response.error);
    }
    return !response.error;
  } catch (err) {
    console.error('Email send failed:', err);
    return false;
  }
};

export const bookSlot = async (
  interviewId: string,
  slot: Slot,
  formData: BookingFormData,
  interview?: Interview | null
): Promise<boolean> => {
  // First check if slot is still available
  const { data: currentSlot, error: checkError } = await supabase
    .from('slots')
    .select('is_booked')
    .eq('id', slot.id)
    .single() as { data: { is_booked: boolean } | null; error: any };

  if (checkError || !currentSlot) {
    toast({
      title: 'Error',
      description: 'Failed to verify slot availability',
      variant: 'destructive',
    });
    return false;
  }

  if (currentSlot.is_booked) {
    toast({
      title: 'Slot No Longer Available',
      description: 'This slot was just booked by someone else. Please select another.',
      variant: 'destructive',
    });
    return false;
  }

  // Create booking
  const { error: bookingError } = await supabase
    .from('bookings')
    .insert({
      interview_id: interviewId,
      slot_id: slot.id,
      student_name: formData.student_name.trim(),
      student_email: formData.student_email.trim().toLowerCase(),
      student_phone: formData.student_phone.trim(),
      panel: slot.panel,
      group_number: slot.group_number,
      is_walkin: false,
      status: 'pending',
    } as any);

  if (bookingError) {
    console.error('Booking error:', bookingError);
    toast({
      title: 'Booking Failed',
      description: 'Unable to complete your booking. Please try again.',
      variant: 'destructive',
    });
    return false;
  }

  // Send confirmation email
  sendEmail(
    formData.student_email.trim().toLowerCase(),
    'Interview Slot Booking Confirmed - FCT Interview System',
    'booking_confirmation',
    {
      student_name: formData.student_name.trim(),
      slot: `${slot.group_number}${slot.panel}`,
      time: slot.time_slot,
      interview_title: interview?.title || 'Interview',
      interview_date: interview?.interview_date || '',
    }
  );

  toast({
    title: 'Booking Confirmed! 🎉',
    description: `Your interview is scheduled at ${slot.time_slot}, Panel ${slot.panel}.`,
  });

  return true;
};

export const bookWalkin = async (
  interviewId: string,
  formData: BookingFormData,
  interview?: Interview | null
): Promise<{ success: boolean; slot?: Slot }> => {
  // Find the next available slot
  const { data: availableSlots, error: slotsError } = await supabase
    .from('slots')
    .select('*')
    .eq('interview_id', interviewId)
    .eq('is_booked', false)
    .order('group_number', { ascending: true })
    .order('panel', { ascending: true })
    .limit(1) as { data: Slot[] | null; error: any };

  if (slotsError || !availableSlots?.length) {
    toast({
      title: 'No Slots Available',
      description: 'All interview slots are currently booked.',
      variant: 'destructive',
    });
    return { success: false };
  }

  const slot = availableSlots[0];

  // Create walk-in booking
  const { error: bookingError } = await supabase
    .from('bookings')
    .insert({
      interview_id: interviewId,
      slot_id: slot.id,
      student_name: formData.student_name.trim(),
      student_email: formData.student_email.trim().toLowerCase(),
      student_phone: formData.student_phone.trim(),
      panel: slot.panel,
      group_number: slot.group_number,
      is_walkin: true,
      status: 'pending',
    } as any);

  if (bookingError) {
    console.error('Walk-in booking error:', bookingError);
    toast({
      title: 'Registration Failed',
      description: 'Unable to register walk-in. Please try again.',
      variant: 'destructive',
    });
    return { success: false };
  }

  // Send walk-in confirmation email
  sendEmail(
    formData.student_email.trim().toLowerCase(),
    'Walk-In Registration Confirmed - FCT Interview System',
    'walkin_confirmation',
    {
      student_name: formData.student_name.trim(),
      slot: `${slot.group_number}${slot.panel}`,
      time: slot.time_slot,
      interview_title: interview?.title || 'Interview',
      interview_date: interview?.interview_date || '',
    }
  );

  toast({
    title: 'Walk-in Registered! 🎉',
    description: `You have been assigned to Slot ${slot.group_number}${slot.panel} (${slot.time_slot}).`,
  });

  return { success: true, slot };
};

export const updateBookingStatus = async (
  bookingId: string,
  status: 'pending' | 'done'
): Promise<boolean> => {
  const { error } = await supabase
    .from('bookings')
    .update({ status } as any)
    .eq('id', bookingId);

  if (error) {
    console.error('Status update error:', error);
    toast({
      title: 'Error',
      description: 'Failed to update status',
      variant: 'destructive',
    });
    return false;
  }

  return true;
};

export const saveEvaluation = async (
  bookingId: string,
  formData: EvaluationFormData
): Promise<boolean> => {
  // Check if evaluation already exists
  const { data: existing } = await supabase
    .from('evaluations')
    .select('id')
    .eq('booking_id', bookingId)
    .maybeSingle() as { data: { id: string } | null };

  if (existing) {
    // Update existing evaluation
    const { error } = await supabase
      .from('evaluations')
      .update({
        award: formData.award,
        communication_skills: formData.communication_skills,
        technical_knowledge: formData.technical_knowledge,
        problem_solving: formData.problem_solving,
        attitude_behavior: formData.attitude_behavior,
        confidence_body_language: formData.confidence_body_language,
      } as any)
      .eq('id', existing.id);

    if (error) {
      console.error('Evaluation update error:', error);
      toast({
        title: 'Error',
        description: 'Failed to update evaluation',
        variant: 'destructive',
      });
      return false;
    }
  } else {
    // Create new evaluation
    const { error } = await supabase
      .from('evaluations')
      .insert({
        booking_id: bookingId,
        award: formData.award,
        communication_skills: formData.communication_skills,
        technical_knowledge: formData.technical_knowledge,
        problem_solving: formData.problem_solving,
        attitude_behavior: formData.attitude_behavior,
        confidence_body_language: formData.confidence_body_language,
      } as any);

    if (error) {
      console.error('Evaluation insert error:', error);
      toast({
        title: 'Error',
        description: 'Failed to save evaluation',
        variant: 'destructive',
      });
      return false;
    }
  }

  toast({
    title: 'Evaluation Saved',
    description: 'The evaluation has been recorded successfully.',
  });

  return true;
};

export const exportToExcel = async (interviewId: string): Promise<void> => {
  const { data: interview } = await supabase
    .from('interviews')
    .select('*')
    .eq('id', interviewId)
    .single() as { data: any };

  const { data: bookings } = await supabase
    .from('bookings')
    .select(`
      *,
      evaluation:evaluations(*),
      certification:certifications(*)
    `)
    .eq('interview_id', interviewId)
    .order('group_number', { ascending: true }) as { data: any[] | null };

  if (!bookings?.length) {
    toast({
      title: 'No Data',
      description: 'There are no bookings to export.',
      variant: 'destructive',
    });
    return;
  }

  // Create CSV content
  const headers = [
    'Interview Title',
    'Date',
    'Slot',
    'Student Name',
    'Email',
    'Mobile',
    'Award',
    'Total Score',
    'Status',
    'Certified',
  ];

  const rows = bookings.map((booking) => {
    const evaluation = Array.isArray(booking.evaluation) ? booking.evaluation[0] : booking.evaluation;
    const certification = Array.isArray(booking.certification) ? booking.certification[0] : booking.certification;
    
    return [
      interview?.title || '',
      interview?.interview_date || '',
      `${booking.group_number}${booking.panel}`,
      booking.student_name,
      booking.student_email,
      booking.student_phone,
      evaluation?.award || '',
      evaluation?.total_score || '',
      booking.status,
      certification?.is_sent ? 'Yes' : 'No',
    ];
  });

  const csvContent = [
    headers.join(','),
    ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
  ].join('\n');

  // Download file
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `interview_${interview?.title || 'export'}_${new Date().toISOString().split('T')[0]}.csv`;
  link.click();

  toast({
    title: 'Export Complete',
    description: 'The data has been downloaded as a CSV file.',
  });
};

export const sendCertificate = async (
  bookingId: string,
  studentEmail: string,
  studentName: string,
  interviewTitle: string,
  interviewDate: string,
  award: string,
  totalScore: number
): Promise<boolean> => {
  // Send certificate email
  const emailSent = await sendEmail(
    studentEmail,
    'Interview Certificate - FCT Interview System',
    'certificate',
    {
      student_name: studentName,
      interview_title: interviewTitle,
      interview_date: interviewDate,
      award,
      total_score: totalScore,
    }
  );

  if (!emailSent) {
    toast({
      title: 'Error',
      description: 'Failed to send certificate email',
      variant: 'destructive',
    });
    return false;
  }

  // Update certification record
  const { data: existing } = await supabase
    .from('certifications')
    .select('id')
    .eq('booking_id', bookingId)
    .maybeSingle() as { data: { id: string } | null };

  if (existing) {
    await supabase
      .from('certifications')
      .update({ is_sent: true, sent_at: new Date().toISOString() } as any)
      .eq('id', existing.id);
  } else {
    await supabase
      .from('certifications')
      .insert({
        booking_id: bookingId,
        is_sent: true,
        sent_at: new Date().toISOString(),
      } as any);
  }

  toast({
    title: 'Certificate Sent! 📧',
    description: `Certificate has been emailed to ${studentEmail}`,
  });

  return true;
};
