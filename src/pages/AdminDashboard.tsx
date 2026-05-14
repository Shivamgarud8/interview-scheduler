import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Plus, Download, RefreshCw, Trash2, Calendar, Clock, Users, 
  AlertTriangle, Check, Award, Briefcase, Send, Timer, X,
  UserX, ArrowRightLeft, Wand2, GripVertical, ArrowRight, Eye
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Footer from '@/components/Footer';
import StatCard from '@/components/StatCard';
import { useAuth } from '@/hooks/useAuth';

import { useInterviews, useSlots, useBookings } from '@/hooks/useInterviews';
import { 
  updateBookingStatus, saveEvaluation, exportToExcel, 
  generateAndSendCertificate, sendAllCertificatesNow, scheduleAllCertificates,
  markAsAbsent, calculateAutoArrange, executeRearrangement, manualRearrange
} from '@/lib/booking-actions';
import { viewCertificatePdfInNewTab, generateAndUploadCertificate, type CertificateData } from '@/lib/certificate-pdf';

import { toast } from '@/hooks/use-toast';
import type { InterviewFormData, BookingWithEvaluation, EvaluationFormData, AwardType, BatchType, Slot, SlotChange } from '@/types/database';
import { AWARD_LABELS, SKILL_LABELS, BATCH_LABELS } from '@/types/database';
import { cn } from '@/lib/utils';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, isAdmin, adminStatus, isLoading: authLoading } = useAuth();

  useEffect(() => {
    if (!authLoading) {
      if (!user || adminStatus !== 'approved') {
        navigate('/auth?returnTo=/admin');
      }
    }
  }, [user, isAdmin, adminStatus, authLoading, navigate]);

  const { interviews, activeInterview, isLoading: interviewLoading, createInterview, selectInterview, deleteInterview, resetAll, refetch: refetchInterviews } = useInterviews();
  const { slots, refetch: refetchSlots } = useSlots(activeInterview?.id || null);
  const { bookings, refetch: refetchBookings } = useBookings(activeInterview?.id || null);

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isEvaluationOpen, setIsEvaluationOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<BookingWithEvaluation | null>(null);
  const [resetCountdown, setResetCountdown] = useState(10);
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
  const [deleteCountdown, setDeleteCountdown] = useState(5);
  const [deleteInterviewId, setDeleteInterviewId] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isBulkSending, setIsBulkSending] = useState(false);
  const [isBulkScheduling, setIsBulkScheduling] = useState(false);
  const [sendingCerts, setSendingCerts] = useState<Set<string>>(new Set());
  
  // Absent state
  const [isAbsentConfirmOpen, setIsAbsentConfirmOpen] = useState(false);
  const [absentBooking, setAbsentBooking] = useState<BookingWithEvaluation | null>(null);

  // Rearrange state
  const [isRearrangeMode, setIsRearrangeMode] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState<BookingWithEvaluation | null>(null);
  const [isManualConfirmOpen, setIsManualConfirmOpen] = useState(false);
  const [targetSlot, setTargetSlot] = useState<Slot | null>(null);

  // Auto arrange state
  const [isAutoArrangePreview, setIsAutoArrangePreview] = useState(false);
  const [autoArrangeChanges, setAutoArrangeChanges] = useState<SlotChange[]>([]);
  const [isAutoArranging, setIsAutoArranging] = useState(false);

  // Custom batch dialog
  const [isCustomBatchOpen, setIsCustomBatchOpen] = useState(false);
  const [customBatchInput, setCustomBatchInput] = useState('');

  const [formData, setFormData] = useState<InterviewFormData>({
    title: '',
    interview_date: '',
    start_time: '09:00',
    end_time: '17:00',
    slot_duration: 20,
    break_duration: 5,
    panels: 4,
    batch: null,
  });

  const [evaluationData, setEvaluationData] = useState<EvaluationFormData>({
    award: 'good',
    communication_skills: 3,
    technical_knowledge: 3,
    problem_solving: 3,
    attitude_behavior: 3,
    confidence_body_language: 3,
    feedback: '',
  });

  // Auto-refresh every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      refetchSlots();
      refetchBookings();
    }, 5000);
    return () => clearInterval(interval);
  }, [refetchSlots, refetchBookings]);

  // Reset countdown timer
  useEffect(() => {
    if (isResetDialogOpen) {
      setResetCountdown(10);
      const timer = setInterval(() => {
        setResetCountdown((prev) => {
          if (prev <= 1) { clearInterval(timer); return 0; }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [isResetDialogOpen]);

  // Delete interview countdown timer
  useEffect(() => {
    if (isDeleteDialogOpen) {
      setDeleteCountdown(5);
      const timer = setInterval(() => {
        setDeleteCountdown((prev) => {
          if (prev <= 1) { clearInterval(timer); return 0; }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [isDeleteDialogOpen]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseInt(value) || 0 : value,
    }));
  };

  const handleCreateInterview = async () => {
    if (!formData.title || !formData.interview_date) {
      toast({ title: 'Missing Fields', description: 'Please fill in all required fields.', variant: 'destructive' });
      return;
    }
    if (!formData.batch) {
      toast({ title: 'Batch Required', description: 'Please select a batch before creating the interview.', variant: 'destructive' });
      return;
    }
    setIsCreating(true);
    const result = await createInterview(formData);
    setIsCreating(false);
    if (result) {
      setIsCreateDialogOpen(false);
      setFormData({ title: '', interview_date: '', start_time: '09:00', end_time: '17:00', slot_duration: 20, break_duration: 5, panels: 4, batch: null });
    }
  };

  const handleStatusToggle = async (booking: BookingWithEvaluation) => {
    if (booking.status === 'absent') return; // Can't toggle absent
    const newStatus = booking.status === 'pending' ? 'done' : 'pending';
    
    if (newStatus === 'done') {
      setSelectedBooking(booking);
      if (booking.evaluation) {
        setEvaluationData({
          award: booking.evaluation.award,
          communication_skills: booking.evaluation.communication_skills,
          technical_knowledge: booking.evaluation.technical_knowledge,
          problem_solving: booking.evaluation.problem_solving,
          attitude_behavior: booking.evaluation.attitude_behavior,
          confidence_body_language: booking.evaluation.confidence_body_language,
          feedback: booking.evaluation.feedback || '',
        });
      } else {
        setEvaluationData({ award: 'good', communication_skills: 3, technical_knowledge: 3, problem_solving: 3, attitude_behavior: 3, confidence_body_language: 3, feedback: '' });
      }
      setIsEvaluationOpen(true);
    } else {
      await updateBookingStatus(booking.id, newStatus);
      refetchBookings();
    }
  };

  const handleSaveEvaluation = async () => {
    if (!selectedBooking) return;
    const success = await saveEvaluation(selectedBooking.id, evaluationData);
    if (success) {
      await updateBookingStatus(selectedBooking.id, 'done');
      setIsEvaluationOpen(false);
      setSelectedBooking(null);
      refetchBookings();
    }
  };

  const handleMarkAbsent = (booking: BookingWithEvaluation) => {
    setAbsentBooking(booking);
    setIsAbsentConfirmOpen(true);
    // Close evaluation dialog if open
    setIsEvaluationOpen(false);
    setSelectedBooking(null);
  };

  const confirmMarkAbsent = async () => {
    if (!absentBooking || !activeInterview) return;
    await markAsAbsent(absentBooking, activeInterview);
    setIsAbsentConfirmOpen(false);
    setAbsentBooking(null);
    refetchBookings();
    refetchSlots();
  };

  const handleExport = () => {
    if (activeInterview) exportToExcel(activeInterview.id);
  };

  const handleReset = async () => {
    const success = await resetAll();
    if (success) setIsResetDialogOpen(false);
  };

  const handleDeleteInterview = async () => {
    if (!deleteInterviewId) return;
    await deleteInterview(deleteInterviewId);
    setIsDeleteDialogOpen(false);
    setDeleteInterviewId(null);
  };

  const buildCertData = (booking: BookingWithEvaluation): CertificateData | null => {
    if (!booking.evaluation || !activeInterview) return null;
    return {
      bookingId: booking.id,
      studentName: booking.student_name,
      courseName: activeInterview.title,
      batch: (activeInterview as any).batch ?? null,
      date: activeInterview.interview_date,
      totalScore: booking.evaluation.total_score,
      award: booking.evaluation.award,
      feedback: booking.evaluation.feedback,
    };
  };

  const handleViewCert = async (booking: BookingWithEvaluation) => {
    const data = buildCertData(booking);
    if (!data) {
      toast({ title: 'No evaluation', description: 'Evaluate this candidate first.', variant: 'destructive' });
      return;
    }
    try {
      await viewCertificatePdfInNewTab(data);
    } catch (err) {
      console.error(err);
      toast({ title: 'Preview failed', description: 'Could not open certificate.', variant: 'destructive' });
    }
  };

  const certUrlProvider = async (booking: any): Promise<string | null> => {
    const eval_ = Array.isArray(booking.evaluation) ? booking.evaluation[0] : booking.evaluation;
    if (!eval_ || !activeInterview) return null;
    return await generateAndUploadCertificate({
      bookingId: booking.id,
      studentName: booking.student_name,
      courseName: activeInterview.title,
      batch: (activeInterview as any).batch ?? null,
      date: activeInterview.interview_date,
      totalScore: eval_.total_score,
      award: eval_.award,
      feedback: eval_.feedback,
    });
  };

  const handleBulkSendNow = async () => {
    if (!activeInterview) return;
    setIsBulkSending(true);
    await sendAllCertificatesNow(activeInterview.id, activeInterview.title, activeInterview.interview_date, (activeInterview as any).batch, certUrlProvider);
    setIsBulkSending(false);
    refetchBookings();
  };

  const handleBulkSchedule = async () => {
    if (!activeInterview) return;
    setIsBulkScheduling(true);
    await scheduleAllCertificates(activeInterview.id, activeInterview.title, activeInterview.interview_date, (activeInterview as any).batch, certUrlProvider);
    setIsBulkScheduling(false);
    refetchBookings();
  };

  const handleQuickSend = async (booking: BookingWithEvaluation) => {
    if (!booking.evaluation || !activeInterview) return;
    setSendingCerts(prev => new Set(prev).add(booking.id));
    const certUrl = await generateAndUploadCertificate(buildCertData(booking)!);
    await generateAndSendCertificate(
      booking.id, booking.student_name, activeInterview.title, activeInterview.interview_date,
      booking.evaluation.award, booking.evaluation.total_score,
      {
        communication_skills: booking.evaluation.communication_skills,
        technical_knowledge: booking.evaluation.technical_knowledge,
        problem_solving: booking.evaluation.problem_solving,
        attitude_behavior: booking.evaluation.attitude_behavior,
        confidence_body_language: booking.evaluation.confidence_body_language,
        feedback: booking.evaluation.feedback || undefined,
      },
      true,
      (activeInterview as any).batch,
      certUrl,
    );
    setSendingCerts(prev => { const n = new Set(prev); n.delete(booking.id); return n; });
    refetchBookings();
  };

  const handleQuickSchedule = async (booking: BookingWithEvaluation) => {
    if (!booking.evaluation || !activeInterview) return;
    setSendingCerts(prev => new Set(prev).add(booking.id));
    const certUrl = await generateAndUploadCertificate(buildCertData(booking)!);
    await generateAndSendCertificate(
      booking.id, booking.student_name, activeInterview.title, activeInterview.interview_date,
      booking.evaluation.award, booking.evaluation.total_score,
      {
        communication_skills: booking.evaluation.communication_skills,
        technical_knowledge: booking.evaluation.technical_knowledge,
        problem_solving: booking.evaluation.problem_solving,
        attitude_behavior: booking.evaluation.attitude_behavior,
        confidence_body_language: booking.evaluation.confidence_body_language,
        feedback: booking.evaluation.feedback || undefined,
      },
      false,
      (activeInterview as any).batch,
      certUrl,
    );
    const { supabase } = await import('@/integrations/supabase/client');
    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000;
    const istNow = new Date(now.getTime() + istOffset);
    let scheduledTime = new Date(istNow);
    scheduledTime.setHours(19, 0, 0, 0);
    if (istNow >= scheduledTime) scheduledTime.setDate(scheduledTime.getDate() + 1);
    const scheduledUtc = new Date(scheduledTime.getTime() - istOffset);
    await supabase.from('certifications').update({ is_scheduled: true, scheduled_time: scheduledUtc.toISOString(), certificate_url: certUrl } as any).eq('booking_id', booking.id);
    setSendingCerts(prev => { const n = new Set(prev); n.delete(booking.id); return n; });
    refetchBookings();
  };

  // Rearrange mode handlers
  const toggleRearrangeMode = () => {
    setIsRearrangeMode(!isRearrangeMode);
    setSelectedCandidate(null);
  };

  const handleSelectCandidateForRearrange = (booking: BookingWithEvaluation) => {
    if (booking.status !== 'pending') {
      toast({ title: 'Cannot Move', description: 'Only pending candidates can be rearranged.', variant: 'destructive' });
      return;
    }
    setSelectedCandidate(booking);
  };

  const handleSelectEmptySlot = (slot: Slot) => {
    if (!selectedCandidate) {
      toast({ title: 'Select a Candidate', description: 'Click on a pending candidate first, then click an empty slot.', variant: 'destructive' });
      return;
    }
    setTargetSlot(slot);
    setIsManualConfirmOpen(true);
  };

  const confirmManualRearrange = async () => {
    if (!selectedCandidate || !targetSlot || !activeInterview) return;
    await manualRearrange(selectedCandidate, targetSlot, activeInterview);
    setIsManualConfirmOpen(false);
    setSelectedCandidate(null);
    setTargetSlot(null);
    setIsRearrangeMode(false);
    refetchBookings();
    refetchSlots();
  };

  // Auto arrange handlers
  const handleAutoArrangePreview = async () => {
    if (!activeInterview) return;
    const changes = await calculateAutoArrange(activeInterview.id, bookings, slots);
    if (changes.length === 0) {
      toast({ title: 'No Changes Needed', description: 'There are no empty slots to fill or no pending candidates to move.' });
      return;
    }
    setAutoArrangeChanges(changes);
    setIsAutoArrangePreview(true);
  };

  const confirmAutoArrange = async () => {
    if (!activeInterview) return;
    setIsAutoArranging(true);
    
    // Before executing, free all old slots first
    for (const change of autoArrangeChanges) {
      const booking = bookings.find(b => b.id === change.bookingId);
      if (booking?.slot_id) {
        const { supabase } = await import('@/integrations/supabase/client');
        await supabase.from('slots').update({ is_booked: false } as any).eq('id', booking.slot_id);
      }
    }
    
    await executeRearrangement(autoArrangeChanges, activeInterview);
    setIsAutoArranging(false);
    setIsAutoArrangePreview(false);
    setAutoArrangeChanges([]);
    refetchBookings();
    refetchSlots();
  };

  const totalScore = 
    evaluationData.communication_skills +
    evaluationData.technical_knowledge +
    evaluationData.problem_solving +
    evaluationData.attitude_behavior +
    evaluationData.confidence_body_language;

  const totalBookings = bookings.length;
  const absentBookings = bookings.filter(b => b.status === 'absent').length;
  const doneBookings = bookings.filter(b => b.status === 'done').length;
  const pendingBookings = bookings.filter(b => b.status === 'pending').length;
  const walkinCount = bookings.filter(b => b.is_walkin).length;
  const certifiedCount = bookings.filter(b => b.certification?.is_sent).length;

  // Empty slots for rearrange mode
  const emptySlots = slots.filter(s => !s.is_booked);

  if (interviewLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-background to-primary/5">
      {/* Header */}
      <header className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Briefcase className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h1 className="text-xl font-bold">FCT Admin Dashboard</h1>
                <p className="text-sm text-muted-foreground">Interview Management System</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 container py-8">
        {/* Actions Bar */}
        <div className="flex flex-wrap items-center gap-3 mb-8">
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="hero" size="lg">
                <Plus className="h-4 w-4" />
                Create Interview
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Create New Interview</DialogTitle>
                <DialogDescription>Configure the interview settings. Slots will be auto-generated.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Interview Title</Label>
                  <Input id="title" name="title" placeholder="e.g., DevOps Trainee" value={formData.title} onChange={handleInputChange} />
                </div>
                <div className="space-y-2">
                  <Label>Batch <span className="text-destructive">*</span></Label>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(BATCH_LABELS) as BatchType[]).map((b) => (
                      <Button
                        key={b}
                        type="button"
                        variant={formData.batch === b ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setFormData(prev => ({ ...prev, batch: b }))}
                        className={cn(
                          'justify-center',
                          formData.batch === b && 'ring-2 ring-primary'
                        )}
                      >
                        {BATCH_LABELS[b]}
                      </Button>
                    ))}
                    <Button
                      type="button"
                      variant={formData.batch && !(formData.batch in BATCH_LABELS) ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => {
                        setCustomBatchInput(
                          formData.batch && !(formData.batch in BATCH_LABELS) ? formData.batch : ''
                        );
                        setIsCustomBatchOpen(true);
                      }}
                      className={cn(
                        'justify-center col-span-2',
                        formData.batch && !(formData.batch in BATCH_LABELS) && 'ring-2 ring-primary'
                      )}
                    >
                      {formData.batch && !(formData.batch in BATCH_LABELS)
                        ? `Custom: ${formData.batch}`
                        : 'Custom…'}
                    </Button>
                  </div>
                  {!formData.batch && (
                    <p className="text-xs text-muted-foreground">Select a batch (or use Custom) to apply the result badge theme.</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="interview_date">Date</Label>
                  <Input id="interview_date" name="interview_date" type="date" value={formData.interview_date} onChange={handleInputChange} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="start_time">Start Time</Label>
                    <Input id="start_time" name="start_time" type="time" value={formData.start_time} onChange={handleInputChange} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="end_time">End Time</Label>
                    <Input id="end_time" name="end_time" type="time" value={formData.end_time} onChange={handleInputChange} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="slot_duration">Slot (min)</Label>
                    <Input id="slot_duration" name="slot_duration" type="number" min={10} max={120} value={formData.slot_duration} onChange={handleInputChange} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="panels">Panels</Label>
                    <Input id="panels" name="panels" type="number" min={1} max={8} value={formData.panels} onChange={handleInputChange} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="break_duration">Break (min)</Label>
                    <Input id="break_duration" name="break_duration" type="number" min={0} max={30} value={formData.break_duration} onChange={handleInputChange} />
                  </div>
                </div>
              </div>
              <Button className="w-full" onClick={handleCreateInterview} disabled={isCreating || !formData.title || !formData.interview_date}>
                {isCreating ? 'Creating...' : 'Create Interview'}
              </Button>
            </DialogContent>
          </Dialog>

          <Button variant="outline" onClick={handleExport} disabled={!activeInterview}>
            <Download className="h-4 w-4" />
            Export Excel
          </Button>

          <Button variant="outline" onClick={() => { refetchSlots(); refetchBookings(); refetchInterviews(); }}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>

          <AlertDialog open={isResetDialogOpen} onOpenChange={setIsResetDialogOpen}>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">
                <Trash2 className="h-4 w-4" />
                Reset
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                  Are you sure?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently delete all interviews, slots, and bookings.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleReset} disabled={resetCountdown > 0} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  {resetCountdown > 0 ? `Wait ${resetCountdown}s...` : 'Yes, Reset Everything'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        {/* Interview Selector */}
        {interviews.length > 0 && (
          <div className="mb-8">
            <Label className="text-sm text-muted-foreground mb-2 block">Select Interview</Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {interviews.map((interview) => (
                <Card 
                  key={interview.id} 
                  className={cn(
                    'cursor-pointer transition-all duration-200',
                    activeInterview?.id === interview.id 
                      ? 'ring-2 ring-primary border-primary shadow-lg' 
                      : 'hover:border-primary/30'
                  )}
                  onClick={() => selectInterview(interview)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-base">{interview.title}</h3>
                        <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(interview.interview_date).toLocaleDateString()}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 text-sm text-muted-foreground">
                          <Clock className="h-3.5 w-3.5" />
                          {interview.start_time} – {interview.end_time}
                        </div>
                      </div>
                      {activeInterview?.id === interview.id && (
                        <Badge variant="default" className="text-xs">Active</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-3 justify-between">
                      <div className="flex gap-3 text-xs text-muted-foreground">
                        <span>{interview.panels} Panels</span>
                        <span>{interview.slot_duration} min slots</span>
                        <span>{interview.total_slots} total</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteInterviewId(interview.id);
                          setIsDeleteDialogOpen(true);
                        }}
                      >
                        <X className="h-3 w-3 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <StatCard title="Total" value={totalBookings} icon={Users} variant="primary" />
          <StatCard title="Pending" value={pendingBookings} icon={Clock} variant="warning" />
          <StatCard title="Done" value={doneBookings} icon={Check} variant="success" />
          <StatCard title="Absent" value={absentBookings} icon={UserX} variant="destructive" />
          <StatCard title="Walk-ins" value={walkinCount} icon={Users} />
          <StatCard title="Result Sent" value={certifiedCount} icon={Award} variant="success" />
        </div>

        {/* Active Interview Info */}
        {activeInterview && (
          <Card className="glass-card mb-8">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">{activeInterview.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Date:</span>{' '}
                  <span className="font-medium">{new Date(activeInterview.interview_date).toLocaleDateString()}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Time:</span>{' '}
                  <span className="font-medium">{activeInterview.start_time} - {activeInterview.end_time}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Panels:</span>{' '}
                  <span className="font-medium">{activeInterview.panels}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Slot Duration:</span>{' '}
                  <span className="font-medium">{activeInterview.slot_duration} min</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mt-4">
                <Button size="sm" variant="default" className="gap-1" disabled={isBulkSending} onClick={handleBulkSendNow}>
                  {isBulkSending ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                  Send All Results Now
                </Button>
                <Button size="sm" variant="outline" className="gap-1" disabled={isBulkScheduling} onClick={handleBulkSchedule}>
                  {isBulkScheduling ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Timer className="h-3 w-3" />}
                  Schedule All Results 7 PM
                </Button>
                <div className="w-px h-8 bg-border mx-1" />
                <Button
                  size="sm"
                  variant={isRearrangeMode ? 'default' : 'outline'}
                  className="gap-1"
                  onClick={toggleRearrangeMode}
                >
                  <ArrowRightLeft className="h-3 w-3" />
                  {isRearrangeMode ? 'Exit Rearrange' : 'Rearrange Slots'}
                </Button>
                <Button size="sm" variant="outline" className="gap-1" onClick={handleAutoArrangePreview}>
                  <Wand2 className="h-3 w-3" />
                  Auto Arrange
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Rearrange Mode: Empty Slots Grid */}
        {isRearrangeMode && emptySlots.length > 0 && (
          <Card className="glass-card mb-6 border-primary/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <GripVertical className="h-4 w-4 text-primary" />
                Empty Slots — Click a candidate below, then click an empty slot to move them
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {emptySlots
                  .sort((a, b) => a.group_number - b.group_number || a.panel.localeCompare(b.panel))
                  .map(slot => (
                    <button
                      key={slot.id}
                      onClick={() => handleSelectEmptySlot(slot)}
                      className={cn(
                        'px-3 py-2 rounded-lg text-sm font-medium transition-all border-2 border-dashed',
                        selectedCandidate
                          ? 'border-primary bg-primary/5 hover:bg-primary/10 cursor-pointer animate-pulse'
                          : 'border-muted-foreground/30 bg-muted/30 text-muted-foreground'
                      )}
                    >
                      {slot.group_number}{slot.panel}
                      <span className="block text-xs font-normal">{slot.time_slot}</span>
                    </button>
                  ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Live Monitoring Table */}
        <Card className="glass-card">
          <CardHeader className="border-b border-border">
            <CardTitle className="text-lg flex items-center gap-2">
              Live Monitoring {activeInterview ? `— ${activeInterview.title}` : ''}
              {isRearrangeMode && (
                <Badge variant="default" className="ml-2 animate-pulse">Rearrange Mode</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">#</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Mobile</TableHead>
                  <TableHead>Slot</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Award</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead className="text-center">Result</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bookings.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      {activeInterview ? 'No bookings yet for this interview' : 'Select or create an interview'}
                    </TableCell>
                  </TableRow>
                ) : (
                  bookings.map((booking, index) => {
                    const isCertified = booking.certification?.is_sent;
                    const hasCertUrl = !!booking.certification?.certificate_url;
                    const isSending = sendingCerts.has(booking.id);
                    const canCertify = booking.status === 'done' && booking.evaluation;
                    const isAbsent = booking.status === 'absent';
                    const isSelected = isRearrangeMode && selectedCandidate?.id === booking.id;

                    return (
                      <TableRow 
                        key={booking.id} 
                        className={cn(
                          isAbsent && 'bg-destructive/5',
                          isRearrangeMode && booking.status === 'pending' && 'cursor-pointer hover:bg-primary/5',
                          isSelected && 'bg-primary/10 ring-1 ring-primary'
                        )}
                        onClick={isRearrangeMode ? () => handleSelectCandidateForRearrange(booking) : undefined}
                      >
                        <TableCell className="font-medium">{index + 1}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {isRearrangeMode && booking.status === 'pending' && (
                              <GripVertical className="h-3.5 w-3.5 text-muted-foreground" />
                            )}
                            {booking.student_name}
                            {booking.is_walkin && (
                              <Badge variant="outline" className="text-xs">Walk-in</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>{booking.student_phone}</TableCell>
                        <TableCell>
                          {isAbsent ? (
                            <span className="text-muted-foreground line-through">{booking.group_number}{booking.panel}</span>
                          ) : (
                            `${booking.group_number}${booking.panel}`
                          )}
                        </TableCell>
                        <TableCell>{booking.slot?.time_slot || '-'}</TableCell>
                        <TableCell>
                          {isAbsent ? (
                            <Badge variant="destructive" className="gap-1">
                              <UserX className="h-3 w-3" />
                              Absent
                            </Badge>
                          ) : (
                            <Button
                              size="sm"
                              variant={booking.status === 'done' ? 'default' : 'outline'}
                              onClick={(e) => { e.stopPropagation(); handleStatusToggle(booking); }}
                              className="gap-1"
                            >
                              {booking.status === 'done' ? (
                                <>
                                  <Check className="h-3 w-3" />
                                  Done
                                </>
                              ) : (
                                'Pending'
                              )}
                            </Button>
                          )}
                        </TableCell>
                        <TableCell>
                          {isAbsent ? (
                            <span className="text-muted-foreground text-xs">—</span>
                          ) : booking.evaluation ? (
                            <Badge variant="secondary">{AWARD_LABELS[booking.evaluation.award]}</Badge>
                          ) : (
                            '-'
                          )}
                        </TableCell>
                        <TableCell>
                          {isAbsent ? (
                            <span className="text-muted-foreground text-xs">—</span>
                          ) : booking.evaluation ? (
                            <span className="font-medium">{booking.evaluation.total_score}/25</span>
                          ) : (
                            '-'
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          {isAbsent ? (
                            <span className="text-muted-foreground text-xs">—</span>
                          ) : (
                            <div className="flex items-center justify-center gap-1">
                              {isCertified ? (
                                <Badge variant="default" className="bg-green-600 text-xs">✓ Sent</Badge>
                              ) : hasCertUrl ? (
                                <Badge variant="secondary" className="text-xs">⏰ Scheduled</Badge>
                              ) : canCertify ? (
                                <>
                                  <Button
                                    size="sm" variant="ghost"
                                    className="h-7 w-7 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
                                    disabled={isSending}
                                    onClick={(e) => { e.stopPropagation(); handleQuickSend(booking); }}
                                    title="Send Now"
                                  >
                                    {isSending ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                                  </Button>
                                  <Button
                                    size="sm" variant="ghost"
                                    className="h-7 w-7 p-0 text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                                    disabled={isSending}
                                    onClick={(e) => { e.stopPropagation(); handleQuickSchedule(booking); }}
                                    title="Schedule for 7 PM"
                                  >
                                    <Timer className="h-3.5 w-3.5" />
                                  </Button>
                                </>
                              ) : null}
                              {booking.evaluation && (
                                <Button
                                  size="sm" variant="ghost"
                                  className="h-7 w-7 p-0 text-primary hover:bg-primary/10"
                                  onClick={(e) => { e.stopPropagation(); handleViewCert(booking); }}
                                  title="View Certificate (opens in new tab)"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </Button>
                              )}
                              {!booking.evaluation && !canCertify && !isCertified && !hasCertUrl && (
                                <span className="text-muted-foreground text-xs">—</span>
                              )}
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      </main>

      <Footer />

      {/* Evaluation Modal */}
      <Dialog open={isEvaluationOpen} onOpenChange={setIsEvaluationOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Award className="h-5 w-5 text-primary" />
              Evaluate Candidate
            </DialogTitle>
            <DialogDescription>
              {selectedBooking && `Evaluating: ${selectedBooking.student_name}`}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <Label>Award</Label>
              <Select
                value={evaluationData.award}
                onValueChange={(value: AwardType) => setEvaluationData(prev => ({ ...prev, award: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(AWARD_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-4">
              <Label>Skills Evaluation (0-5)</Label>
              {SKILL_LABELS.map(({ key, label }) => (
                <div key={key} className="flex items-center justify-between gap-4">
                  <span className="text-sm flex-1">{label}</span>
                  <div className="flex gap-1">
                    {[0, 1, 2, 3, 4, 5].map((score) => (
                      <Button
                        key={score}
                        size="sm"
                        variant={evaluationData[key as keyof EvaluationFormData] === score ? 'default' : 'outline'}
                        className="w-8 h-8 p-0"
                        onClick={() => setEvaluationData(prev => ({ ...prev, [key]: score }))}
                      >
                        {score}
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-lg bg-primary/10 text-center">
              <p className="text-sm text-muted-foreground">Total Score</p>
              <p className="text-3xl font-bold text-primary">{totalScore}/25</p>
            </div>

            <div className="space-y-2">
              <Label>Feedback / Remarks <span className="text-muted-foreground text-xs">(Optional)</span></Label>
              <textarea
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                placeholder="Optional feedback for the student (will be sent via email)"
                value={evaluationData.feedback}
                onChange={(e) => setEvaluationData(prev => ({ ...prev, feedback: e.target.value }))}
                rows={3}
              />
            </div>
          </div>

          <div className="flex gap-3">
            {selectedBooking && selectedBooking.status === 'pending' && (
              <Button 
                variant="destructive" 
                onClick={() => selectedBooking && handleMarkAbsent(selectedBooking)}
                className="gap-1"
              >
                <UserX className="h-4 w-4" />
                Mark Absent
              </Button>
            )}
            <Button variant="outline" onClick={() => setIsEvaluationOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button onClick={handleSaveEvaluation} className="flex-1">
              💾 Save Evaluation
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Absent Confirmation Dialog */}
      <AlertDialog open={isAbsentConfirmOpen} onOpenChange={setIsAbsentConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <UserX className="h-5 w-5" />
              Mark as Absent?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {absentBooking && (
                <>
                  <strong>{absentBooking.student_name}</strong> (Slot {absentBooking.group_number}{absentBooking.panel}) will be marked as absent.
                  <br /><br />
                  This will:
                  <ul className="list-disc ml-4 mt-2 space-y-1">
                    <li>Set candidate status to <strong className="text-destructive">Absent</strong></li>
                    <li>Free their slot for rearrangement</li>
                    <li>Remove any existing evaluation</li>
                    <li>Send an absent notification email</li>
                  </ul>
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmMarkAbsent} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              <UserX className="h-4 w-4 mr-1" />
              Yes, Mark Absent
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Manual Rearrange Confirmation Dialog */}
      <Dialog open={isManualConfirmOpen} onOpenChange={setIsManualConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5 text-primary" />
              Confirm Slot Rearrangement
            </DialogTitle>
            <DialogDescription>Review the slot change before confirming.</DialogDescription>
          </DialogHeader>
          {selectedCandidate && targetSlot && (
            <div className="py-4 space-y-4">
              <div className="p-3 rounded-lg bg-muted">
                <p className="font-medium">{selectedCandidate.student_name}</p>
                <p className="text-sm text-muted-foreground">{selectedCandidate.student_email}</p>
              </div>
              <div className="flex items-center justify-center gap-4">
                <div className="text-center p-3 rounded-lg bg-destructive/10 flex-1">
                  <p className="text-xs text-muted-foreground">Old Slot</p>
                  <p className="text-lg font-bold text-destructive">{selectedCandidate.group_number}{selectedCandidate.panel}</p>
                  <p className="text-xs text-muted-foreground">{selectedCandidate.slot?.time_slot}</p>
                </div>
                <ArrowRight className="h-5 w-5 text-primary" />
                <div className="text-center p-3 rounded-lg bg-success/10 flex-1">
                  <p className="text-xs text-muted-foreground">New Slot</p>
                  <p className="text-lg font-bold text-success">{targetSlot.group_number}{targetSlot.panel}</p>
                  <p className="text-xs text-muted-foreground">{targetSlot.time_slot}</p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsManualConfirmOpen(false)}>Cancel</Button>
            <Button onClick={confirmManualRearrange} className="gap-1">
              <Check className="h-4 w-4" />
              Confirm Rearrangement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Auto Arrange Preview Dialog */}
      <Dialog open={isAutoArrangePreview} onOpenChange={setIsAutoArrangePreview}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wand2 className="h-5 w-5 text-primary" />
              Auto Arrange Preview
            </DialogTitle>
            <DialogDescription>
              {autoArrangeChanges.length} candidate(s) will be moved. Review changes below.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 max-h-[400px] overflow-y-auto space-y-3">
            {autoArrangeChanges.map((change, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{change.studentName}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-mono bg-destructive/10 text-destructive px-2 py-0.5 rounded">
                    {change.oldSlotLabel}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-primary" />
                  <span className="text-sm font-mono bg-success/10 text-success px-2 py-0.5 rounded">
                    {change.newSlotLabel}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAutoArrangePreview(false)}>Cancel</Button>
            <Button onClick={confirmAutoArrange} disabled={isAutoArranging} className="gap-1">
              {isAutoArranging ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
              {isAutoArranging ? 'Arranging...' : 'Confirm Auto Arrange'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Interview Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Delete This Interview?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove this interview and all its candidates, slots, evaluations, and certificates. Other interviews will not be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteInterviewId(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteInterview} disabled={deleteCountdown > 0} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {deleteCountdown > 0 ? `Deleting in ${deleteCountdown}s...` : 'Yes, Delete Interview'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Custom Batch Dialog */}
      <Dialog open={isCustomBatchOpen} onOpenChange={setIsCustomBatchOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Custom Batch Name</DialogTitle>
            <DialogDescription>Enter a custom batch name to use for this interview's certificates and emails.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="custom_batch">Batch Name</Label>
            <Input
              id="custom_batch"
              autoFocus
              placeholder="e.g., Cloud Engineering 2026"
              value={customBatchInput}
              onChange={(e) => setCustomBatchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && customBatchInput.trim()) {
                  setFormData(prev => ({ ...prev, batch: customBatchInput.trim() }));
                  setIsCustomBatchOpen(false);
                }
              }}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCustomBatchOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                const v = customBatchInput.trim();
                if (!v) {
                  toast({ title: 'Batch Name Required', description: 'Please enter a batch name.', variant: 'destructive' });
                  return;
                }
                setFormData(prev => ({ ...prev, batch: v }));
                setIsCustomBatchOpen(false);
              }}
            >
              Save Batch
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminDashboard;
