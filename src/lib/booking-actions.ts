import { supabase } from '@/integrations/supabase/client';
import type { BookingFormData, Slot, EvaluationFormData, Interview, BookingWithEvaluation, SlotChange } from '@/types/database';
import { toast } from '@/hooks/use-toast';
import * as XLSX from 'xlsx';

// Helper to send emails via edge function
const sendEmail = async (
  to: string,
  subject: string,
  type: 'booking_confirmation' | 'walkin_confirmation' | 'certificate' | 'absent_notification' | 'slot_rearranged',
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
  status: 'pending' | 'done' | 'absent'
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

export const markAsAbsent = async (
  booking: BookingWithEvaluation,
  interview: Interview
): Promise<boolean> => {
  // 1. Update booking status to absent
  const { error: statusError } = await supabase
    .from('bookings')
    .update({ status: 'absent' } as any)
    .eq('id', booking.id);

  if (statusError) {
    console.error('Absent status update error:', statusError);
    toast({ title: 'Error', description: 'Failed to mark as absent', variant: 'destructive' });
    return false;
  }

  // 2. Free up the slot
  if (booking.slot_id) {
    await supabase
      .from('slots')
      .update({ is_booked: false } as any)
      .eq('id', booking.slot_id);
  }

  // 3. Remove the slot association from booking
  await supabase
    .from('bookings')
    .update({ slot_id: null } as any)
    .eq('id', booking.id);

  // 4. Delete any evaluation and certification for this booking
  await supabase.from('evaluations').delete().eq('booking_id', booking.id);
  await supabase.from('certifications').delete().eq('booking_id', booking.id);

  // 5. Send absent notification email
  sendEmail(
    booking.student_email,
    `Interview Absence Notice – ${interview.title}`,
    'absent_notification',
    {
      student_name: booking.student_name,
      slot: `${booking.group_number}${booking.panel}`,
      time: booking.slot?.time_slot || '',
      interview_title: interview.title,
      interview_date: interview.interview_date,
    }
  );

  toast({
    title: 'Marked as Absent',
    description: `${booking.student_name} has been marked absent. Slot freed.`,
  });

  return true;
};

// Calculate what auto-arrange would do (preview)
export const calculateAutoArrange = async (
  interviewId: string,
  bookings: BookingWithEvaluation[],
  slots: Slot[]
): Promise<SlotChange[]> => {
  // Get all empty (unbooked) slots ordered by group_number then panel
  const emptySlots = slots
    .filter(s => !s.is_booked)
    .sort((a, b) => a.group_number - b.group_number || a.panel.localeCompare(b.panel));

  if (emptySlots.length === 0) return [];

  // Get all pending bookings that come AFTER the first empty slot
  const firstEmpty = emptySlots[0];
  const firstEmptyIndex = slots.findIndex(s => s.id === firstEmpty.id);

  // Get pending bookings that are in slots after the first empty slot
  const pendingBookings = bookings
    .filter(b => b.status === 'pending' && b.slot_id)
    .filter(b => {
      const slotIdx = slots.findIndex(s => s.id === b.slot_id);
      return slotIdx > firstEmptyIndex;
    })
    .sort((a, b) => {
      const aIdx = slots.findIndex(s => s.id === a.slot_id);
      const bIdx = slots.findIndex(s => s.id === b.slot_id);
      return aIdx - bIdx;
    });

  if (pendingBookings.length === 0) return [];

  const changes: SlotChange[] = [];
  let availableEmptySlots = [...emptySlots];

  for (const booking of pendingBookings) {
    if (availableEmptySlots.length === 0) break;

    const currentSlot = slots.find(s => s.id === booking.slot_id);
    if (!currentSlot) continue;

    // Only move up (to earlier slot)
    const targetSlot = availableEmptySlots[0];
    const targetIdx = slots.findIndex(s => s.id === targetSlot.id);
    const currentIdx = slots.findIndex(s => s.id === currentSlot.id);

    if (targetIdx >= currentIdx) continue; // Don't move down

    changes.push({
      bookingId: booking.id,
      studentName: booking.student_name,
      studentEmail: booking.student_email,
      oldSlotLabel: `${currentSlot.group_number}${currentSlot.panel}`,
      newSlotLabel: `${targetSlot.group_number}${targetSlot.panel}`,
      oldTime: currentSlot.time_slot,
      newTime: targetSlot.time_slot,
      newSlotId: targetSlot.id,
      newGroupNumber: targetSlot.group_number,
      newPanel: targetSlot.panel,
    });

    // Remove the used empty slot, add the freed current slot
    availableEmptySlots.shift();
    // The current slot becomes empty — add it in sorted order
    const insertIdx = availableEmptySlots.findIndex(
      s => (s.group_number > currentSlot.group_number) ||
        (s.group_number === currentSlot.group_number && s.panel > currentSlot.panel)
    );
    if (insertIdx === -1) {
      availableEmptySlots.push(currentSlot);
    } else {
      availableEmptySlots.splice(insertIdx, 0, currentSlot);
    }
  }

  return changes;
};

// Execute slot rearrangement (for both manual and auto)
export const executeRearrangement = async (
  changes: SlotChange[],
  interview: Interview
): Promise<boolean> => {
  try {
    for (const change of changes) {
      // Free old slot (trigger handles this via booking update)
      // Update booking to new slot
      const { error } = await supabase
        .from('bookings')
        .update({
          slot_id: change.newSlotId,
          group_number: change.newGroupNumber,
          panel: change.newPanel,
        } as any)
        .eq('id', change.bookingId);

      if (error) {
        console.error('Rearrangement error for', change.studentName, error);
        continue;
      }

      // Mark new slot as booked
      await supabase
        .from('slots')
        .update({ is_booked: true } as any)
        .eq('id', change.newSlotId);

      // Send rearrangement email
      sendEmail(
        change.studentEmail,
        `Interview Slot Rearranged – ${interview.title}`,
        'slot_rearranged',
        {
          student_name: change.studentName,
          interview_title: interview.title,
          interview_date: interview.interview_date,
          old_slot: change.oldSlotLabel,
          new_slot: change.newSlotLabel,
          old_time: change.oldTime,
          new_time: change.newTime,
        }
      );
    }

    toast({
      title: 'Slots Rearranged ✅',
      description: `${changes.length} candidate(s) moved. Email notifications sent.`,
    });
    return true;
  } catch (err) {
    console.error('Rearrangement error:', err);
    toast({ title: 'Error', description: 'Failed to rearrange slots', variant: 'destructive' });
    return false;
  }
};

// Manual rearrange: move a single candidate to a specific empty slot
export const manualRearrange = async (
  booking: BookingWithEvaluation,
  targetSlot: Slot,
  interview: Interview
): Promise<boolean> => {
  const oldSlotLabel = `${booking.group_number}${booking.panel}`;
  const oldTime = booking.slot?.time_slot || '';

  // Free old slot
  if (booking.slot_id) {
    await supabase
      .from('slots')
      .update({ is_booked: false } as any)
      .eq('id', booking.slot_id);
  }

  // Update booking
  const { error } = await supabase
    .from('bookings')
    .update({
      slot_id: targetSlot.id,
      group_number: targetSlot.group_number,
      panel: targetSlot.panel,
    } as any)
    .eq('id', booking.id);

  if (error) {
    console.error('Manual rearrangement error:', error);
    toast({ title: 'Error', description: 'Failed to rearrange slot', variant: 'destructive' });
    return false;
  }

  // Book new slot
  await supabase
    .from('slots')
    .update({ is_booked: true } as any)
    .eq('id', targetSlot.id);

  // Send email
  sendEmail(
    booking.student_email,
    `Interview Slot Rearranged – ${interview.title}`,
    'slot_rearranged',
    {
      student_name: booking.student_name,
      interview_title: interview.title,
      interview_date: interview.interview_date,
      old_slot: oldSlotLabel,
      new_slot: `${targetSlot.group_number}${targetSlot.panel}`,
      old_time: oldTime,
      new_time: targetSlot.time_slot,
    }
  );

  toast({
    title: 'Slot Rearranged ✅',
    description: `${booking.student_name} moved to ${targetSlot.group_number}${targetSlot.panel}.`,
  });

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
        feedback: formData.feedback || null,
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
        feedback: formData.feedback || null,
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

  const headerData: any[][] = [
    [`Interview Title: ${interview?.title || ''}`],
    [`Date: ${interview?.interview_date || ''}`],
    [`Time: ${interview?.start_time || ''} – ${interview?.end_time || ''}`],
    [`Total Students: ${bookings.length}`],
    [`Panels: ${interview?.panels || ''}`],
    [`Slot Duration: ${interview?.slot_duration || ''} Minutes`],
    [],
    ['#', 'Slot', 'Student Name', 'Email', 'Mobile', 'Award', 'Total Score', 'Status', 'Certified'],
  ];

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
      booking.status === 'done' ? 'Done' : booking.status === 'absent' ? 'Absent' : 'Pending',
      certification?.is_sent ? 'Yes' : 'No',
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(headerData);

  ws['!cols'] = [
    { wch: 5 }, { wch: 8 }, { wch: 25 }, { wch: 30 }, { wch: 15 },
    { wch: 15 }, { wch: 12 }, { wch: 10 }, { wch: 10 },
  ];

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
    feedback?: string;
  },
  sendNow: boolean,
  batch?: string | null,
  certificateUrl?: string | null,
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
        feedback: evaluation.feedback || null,
        batch: batch || null,
        certificate_url: certificateUrl || null,
      },
    });

    if (response.error) {
      console.error('Result send error:', response.error);
      toast({ title: 'Error', description: 'Failed to send result', variant: 'destructive' });
      return false;
    }

    toast({
      title: sendNow ? 'Result Sent! 📧' : 'Result Scheduled ⏰',
      description: sendNow
        ? `Result emailed to the candidate.`
        : `Result scheduled — will be emailed at 7:00 PM.`,
    });

    return true;
  } catch (err) {
    console.error('Result send error:', err);
    toast({ title: 'Error', description: 'Failed to send result', variant: 'destructive' });
    return false;
  }
};

export const sendCertificate = generateAndSendCertificate;

type CertUrlProvider = (booking: any) => Promise<string | null>;

export const sendAllCertificatesNow = async (
  interviewId: string,
  interviewTitle: string,
  interviewDate: string,
  batch?: string | null,
  getCertUrl?: CertUrlProvider,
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

    const certUrl = getCertUrl ? await getCertUrl(booking) : null;

    const success = await generateAndSendCertificate(
      booking.id, booking.student_name, interviewTitle, interviewDate,
      eval_.award, eval_.total_score,
      {
        communication_skills: eval_.communication_skills,
        technical_knowledge: eval_.technical_knowledge,
        problem_solving: eval_.problem_solving,
        attitude_behavior: eval_.attitude_behavior,
        confidence_body_language: eval_.confidence_body_language,
        feedback: eval_.feedback || undefined,
      },
      true,
      batch,
      certUrl,
    );
    if (success) sent++;
  }

  toast({ title: `Bulk Send Complete`, description: `${sent} result(s) sent successfully.` });
  return sent;
};

export const scheduleAllCertificates = async (
  interviewId: string,
  interviewTitle: string,
  interviewDate: string,
  batch?: string | null,
  getCertUrl?: CertUrlProvider,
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

  const now = new Date();
  const istOffset = 5.5 * 60 * 60 * 1000;
  const istNow = new Date(now.getTime() + istOffset);
  let scheduledTime = new Date(istNow);
  scheduledTime.setHours(19, 0, 0, 0);
  if (istNow >= scheduledTime) {
    scheduledTime.setDate(scheduledTime.getDate() + 1);
  }
  const scheduledUtc = new Date(scheduledTime.getTime() - istOffset);

  let scheduled = 0;
  for (const booking of bookings) {
    const eval_ = Array.isArray(booking.evaluation) ? booking.evaluation[0] : booking.evaluation;
    const cert = Array.isArray(booking.certification) ? booking.certification[0] : booking.certification;
    if (!eval_ || cert?.is_sent) continue;

    const certUrl = getCertUrl ? await getCertUrl(booking) : null;

    const success = await generateAndSendCertificate(
      booking.id, booking.student_name, interviewTitle, interviewDate,
      eval_.award, eval_.total_score,
      {
        communication_skills: eval_.communication_skills,
        technical_knowledge: eval_.technical_knowledge,
        problem_solving: eval_.problem_solving,
        attitude_behavior: eval_.attitude_behavior,
        confidence_body_language: eval_.confidence_body_language,
        feedback: eval_.feedback || undefined,
      },
      false,
      batch,
      certUrl,
    );
    if (success) {
      await supabase
        .from('certifications')
        .update({ is_scheduled: true, scheduled_time: scheduledUtc.toISOString(), certificate_url: certUrl || null } as any)
        .eq('booking_id', booking.id);
      scheduled++;
    }
  }

  toast({ title: `Results Scheduled ⏰`, description: `${scheduled} result(s) scheduled for 7:00 PM IST.` });
  return scheduled;
};

