import { supabase } from '@/integrations/supabase/client';
import type { BookingFormData, Slot, EvaluationFormData, Interview } from '@/types/database';
import { toast } from '@/hooks/use-toast';
import * as XLSX from 'xlsx';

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
  const { data: currentSlot, error: checkError } = await supabase
    .from('slots')
    .select('is_booked')
    .eq('id', slot.id)
    .single() as { data: { is_booked: boolean } | null; error: any };

  if (checkError || !currentSlot) {
    toast({ title: 'Error', description: 'Failed to verify slot availability', variant: 'destructive' });
    return false;
  }

  if (currentSlot.is_booked) {
    toast({ title: 'Slot No Longer Available', description: 'This slot was just booked by someone else.', variant: 'destructive' });
    return false;
  }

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
    toast({ title: 'Booking Failed', description: 'Unable to complete your booking.', variant: 'destructive' });
    return false;
  }

  // Send confirmation email (async, don't block)
  sendEmail(
    formData.student_email.trim().toLowerCase(),
    `Interview Slot Confirmation – ${interview?.title || 'Interview'}`,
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
  const { data: availableSlots, error: slotsError } = await supabase
    .from('slots')
    .select('*')
    .eq('interview_id', interviewId)
    .eq('is_booked', false)
    .order('group_number', { ascending: true })
    .order('panel', { ascending: true })
    .limit(1) as { data: Slot[] | null; error: any };

  if (slotsError || !availableSlots?.length) {
    toast({ title: 'No Slots Available', description: 'All interview slots are currently booked.', variant: 'destructive' });
    return { success: false };
  }

  const slot = availableSlots[0];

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
    toast({ title: 'Registration Failed', description: 'Unable to register walk-in.', variant: 'destructive' });
    return { success: false };
  }

  sendEmail(
    formData.student_email.trim().toLowerCase(),
    `Interview Slot Confirmation – ${interview?.title || 'Interview'}`,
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
    toast({ title: 'Error', description: 'Failed to update status', variant: 'destructive' });
    return false;
  }
  return true;
};

export const saveEvaluation = async (
  bookingId: string,
  formData: EvaluationFormData
): Promise<boolean> => {
  const { data: existing } = await supabase
    .from('evaluations')
    .select('id')
    .eq('booking_id', bookingId)
    .maybeSingle() as { data: { id: string } | null };

  if (existing) {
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
      toast({ title: 'Error', description: 'Failed to update evaluation', variant: 'destructive' });
      return false;
    }
  } else {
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
      toast({ title: 'Error', description: 'Failed to save evaluation', variant: 'destructive' });
      return false;
    }
  }

  toast({ title: 'Evaluation Saved', description: 'The evaluation has been recorded.' });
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
    toast({ title: 'No Data', description: 'There are no bookings to export.', variant: 'destructive' });
    return;
  }

  const wb = XLSX.utils.book_new();

  // Header info rows
  const headerData: any[][] = [
    [`Interview Title: ${interview?.title || ''}`],
    [`Date: ${interview?.interview_date || ''}`],
    [`Time: ${interview?.start_time || ''} – ${interview?.end_time || ''}`],
    [`Total Students: ${bookings.length}`],
    [`Panels: ${interview?.panels || ''}`],
    [`Slot Duration: ${interview?.slot_duration || ''} Minutes`],
    [], // blank row
    ['#', 'Slot', 'Student Name', 'Email', 'Mobile', 'Award', 'Total Score', 'Status', 'Certified'],
  ];

  // Data rows
  bookings.forEach((booking, index) => {
    const evaluation = Array.isArray(booking.evaluation) ? booking.evaluation[0] : booking.evaluation;
    const certification = Array.isArray(booking.certification) ? booking.certification[0] : booking.certification;

    headerData.push([
      index + 1,
      `${booking.group_number}${booking.panel}`,
      booking.student_name,
      booking.student_email,
      booking.student_phone,
      evaluation?.award ? evaluation.award.charAt(0).toUpperCase() + evaluation.award.slice(1).replace('_', ' ') : '',
      evaluation?.total_score ? `${evaluation.total_score} / 25` : '',
      booking.status === 'done' ? 'Done' : 'Pending',
      certification?.is_sent ? 'Yes' : 'No',
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(headerData);

  // Column widths
  ws['!cols'] = [
    { wch: 5 },   // #
    { wch: 8 },   // Slot
    { wch: 25 },  // Name
    { wch: 30 },  // Email
    { wch: 15 },  // Mobile
    { wch: 15 },  // Award
    { wch: 12 },  // Score
    { wch: 10 },  // Status
    { wch: 10 },  // Certified
  ];

  // Merge header title across columns
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 8 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 8 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 8 } },
    { s: { r: 3, c: 0 }, e: { r: 3, c: 8 } },
    { s: { r: 4, c: 0 }, e: { r: 4, c: 8 } },
    { s: { r: 5, c: 0 }, e: { r: 5, c: 8 } },
  ];

  const titleSafe = (interview?.title || 'Report').replace(/[^a-zA-Z0-9 ]/g, '_');
  XLSX.utils.book_append_sheet(wb, ws, titleSafe.substring(0, 31));

  const fileName = `${titleSafe.replace(/ /g, '_')}_${interview?.interview_date || 'export'}_Report.xlsx`;
  XLSX.writeFile(wb, fileName);

  toast({ title: 'Export Complete', description: `Downloaded ${fileName}` });
};

export const generateAndSendCertificate = async (
  bookingId: string,
  studentName: string,
  interviewTitle: string,
  interviewDate: string,
  award: string,
  totalScore: number,
  evaluation: {
    communication_skills: number;
    technical_knowledge: number;
    problem_solving: number;
    attitude_behavior: number;
    confidence_body_language: number;
  },
  sendNow: boolean
): Promise<boolean> => {
  try {
    const response = await supabase.functions.invoke('generate-certificate', {
      body: {
        booking_id: bookingId,
        student_name: studentName,
        interview_title: interviewTitle,
        interview_date: interviewDate,
        award,
        total_score: totalScore,
        communication_skills: evaluation.communication_skills,
        technical_knowledge: evaluation.technical_knowledge,
        problem_solving: evaluation.problem_solving,
        attitude_behavior: evaluation.attitude_behavior,
        confidence_body_language: evaluation.confidence_body_language,
        send_email: sendNow,
      },
    });

    if (response.error) {
      console.error('Certificate generation error:', response.error);
      toast({ title: 'Error', description: 'Failed to generate certificate', variant: 'destructive' });
      return false;
    }

    toast({
      title: sendNow ? 'Certificate Sent! 📧' : 'Certificate Scheduled ⏰',
      description: sendNow
        ? `Certificate generated and emailed to the candidate.`
        : `Certificate generated. Will be emailed at 7:00 PM.`,
    });

    return true;
  } catch (err) {
    console.error('Certificate error:', err);
    toast({ title: 'Error', description: 'Certificate generation failed', variant: 'destructive' });
    return false;
  }
};

// Keep legacy function for backward compat
export const sendCertificate = generateAndSendCertificate;

// Bulk: Send all certificates now for an interview
export const sendAllCertificatesNow = async (
  interviewId: string,
  interviewTitle: string,
  interviewDate: string
): Promise<number> => {
  const { data: bookings } = await supabase
    .from('bookings')
    .select(`*, evaluation:evaluations(*), certification:certifications(*)`)
    .eq('interview_id', interviewId)
    .eq('status', 'done') as { data: any[] | null };

  if (!bookings?.length) {
    toast({ title: 'No Eligible Candidates', description: 'No candidates with Done status found.', variant: 'destructive' });
    return 0;
  }

  let sent = 0;
  for (const booking of bookings) {
    const eval_ = Array.isArray(booking.evaluation) ? booking.evaluation[0] : booking.evaluation;
    const cert = Array.isArray(booking.certification) ? booking.certification[0] : booking.certification;
    if (!eval_ || cert?.is_sent) continue;

    const success = await generateAndSendCertificate(
      booking.id, booking.student_name, interviewTitle, interviewDate,
      eval_.award, eval_.total_score,
      {
        communication_skills: eval_.communication_skills,
        technical_knowledge: eval_.technical_knowledge,
        problem_solving: eval_.problem_solving,
        attitude_behavior: eval_.attitude_behavior,
        confidence_body_language: eval_.confidence_body_language,
      },
      true
    );
    if (success) sent++;
  }

  toast({ title: `Bulk Send Complete`, description: `${sent} certificate(s) sent successfully.` });
  return sent;
};

// Bulk: Schedule all certificates for 7 PM
export const scheduleAllCertificates = async (
  interviewId: string,
  interviewTitle: string,
  interviewDate: string
): Promise<number> => {
  const { data: bookings } = await supabase
    .from('bookings')
    .select(`*, evaluation:evaluations(*), certification:certifications(*)`)
    .eq('interview_id', interviewId)
    .eq('status', 'done') as { data: any[] | null };

  if (!bookings?.length) {
    toast({ title: 'No Eligible Candidates', description: 'No candidates with Done status found.', variant: 'destructive' });
    return 0;
  }

  // Calculate next 7 PM IST
  const now = new Date();
  const istOffset = 5.5 * 60 * 60 * 1000;
  const istNow = new Date(now.getTime() + istOffset);
  let scheduledTime = new Date(istNow);
  scheduledTime.setHours(19, 0, 0, 0);
  if (istNow >= scheduledTime) {
    scheduledTime.setDate(scheduledTime.getDate() + 1);
  }
  // Convert back to UTC
  const scheduledUtc = new Date(scheduledTime.getTime() - istOffset);

  let scheduled = 0;
  for (const booking of bookings) {
    const eval_ = Array.isArray(booking.evaluation) ? booking.evaluation[0] : booking.evaluation;
    const cert = Array.isArray(booking.certification) ? booking.certification[0] : booking.certification;
    if (!eval_ || cert?.is_sent) continue;

    // Generate certificate but don't send
    const success = await generateAndSendCertificate(
      booking.id, booking.student_name, interviewTitle, interviewDate,
      eval_.award, eval_.total_score,
      {
        communication_skills: eval_.communication_skills,
        technical_knowledge: eval_.technical_knowledge,
        problem_solving: eval_.problem_solving,
        attitude_behavior: eval_.attitude_behavior,
        confidence_body_language: eval_.confidence_body_language,
      },
      false
    );
    if (success) {
      // Mark as scheduled
      await supabase
        .from('certifications')
        .update({ is_scheduled: true, scheduled_time: scheduledUtc.toISOString() } as any)
        .eq('booking_id', booking.id);
      scheduled++;
    }
  }

  toast({ title: `Certificates Scheduled ⏰`, description: `${scheduled} certificate(s) scheduled for 7:00 PM IST.` });
  return scheduled;
};
