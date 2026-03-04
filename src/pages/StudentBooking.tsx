import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Clock, Users, Calendar, UserPlus, Check, ArrowLeft, Briefcase } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Footer from '@/components/Footer';
import { useActiveInterviews, useSlots } from '@/hooks/useInterviews';
import { bookSlot, bookWalkin } from '@/lib/booking-actions';
import type { Interview, Slot, BookingFormData } from '@/types/database';
import { cn } from '@/lib/utils';
import SlotFilters, { type StatusFilter, type TimeFilter } from '@/components/SlotFilters';

const formSchema = z.object({
  student_name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  student_email: z.string().email('Invalid email address').max(255),
  student_phone: z.string().min(10, 'Phone must be at least 10 digits').max(15),
});

const StudentBooking = () => {
  const navigate = useNavigate();
  const { interviews, isLoading: interviewsLoading } = useActiveInterviews();
  const [selectedInterview, setSelectedInterview] = useState<Interview | null>(null);
  const { slots, isLoading: slotsLoading, refetch } = useSlots(selectedInterview?.id || null);
  
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isWalkinDialogOpen, setIsWalkinDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<BookingFormData>({
    student_name: '',
    student_email: '',
    student_phone: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [statusFilters, setStatusFilters] = useState<StatusFilter[]>(['all']);
  const [timeFilters, setTimeFilters] = useState<TimeFilter[]>([]);

  // Auto-refresh every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (selectedInterview) refetch();
    }, 5000);
    return () => clearInterval(interval);
  }, [refetch, selectedInterview]);

  const validateForm = () => {
    try {
      formSchema.parse(formData);
      setErrors({});
      return true;
    } catch (e) {
      if (e instanceof z.ZodError) {
        const newErrors: Record<string, string> = {};
        e.errors.forEach((err) => {
          if (err.path[0]) {
            newErrors[err.path[0].toString()] = err.message;
          }
        });
        setErrors(newErrors);
      }
      return false;
    }
  };

  const handleSlotClick = (slot: Slot) => {
    if (slot.is_booked) return;
    setSelectedSlot(slot);
    setIsDialogOpen(true);
  };

  const handleBooking = async () => {
    if (!validateForm() || !selectedSlot || !selectedInterview) return;
    
    setIsSubmitting(true);
    const success = await bookSlot(selectedInterview.id, selectedSlot, formData, selectedInterview);
    setIsSubmitting(false);
    
    if (success) {
      setIsDialogOpen(false);
      setSelectedSlot(null);
      setFormData({ student_name: '', student_email: '', student_phone: '' });
      refetch();
    }
  };

  const handleWalkin = async () => {
    if (!validateForm() || !selectedInterview) return;
    
    setIsSubmitting(true);
    const { success } = await bookWalkin(selectedInterview.id, formData, selectedInterview);
    setIsSubmitting(false);
    
    if (success) {
      setIsWalkinDialogOpen(false);
      setFormData({ student_name: '', student_email: '', student_phone: '' });
      refetch();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // Filter slots
  const parseSlotHour = (slot: Slot): number => {
    // start_time is like "09:00:00" or "14:30:00"
    const parts = slot.start_time.split(':');
    return parseInt(parts[0], 10);
  };

  const filteredSlots = slots.filter(slot => {
    // Status filter
    if (!statusFilters.includes('all')) {
      if (statusFilters.includes('available') && slot.is_booked) return false;
      if (statusFilters.includes('booked') && !slot.is_booked) return false;
      if (statusFilters.length === 1 && statusFilters[0] === 'available' && slot.is_booked) return false;
      if (statusFilters.length === 1 && statusFilters[0] === 'booked' && !slot.is_booked) return false;
    }
    // Time filter
    if (timeFilters.length > 0) {
      const h = parseSlotHour(slot);
      const matchesAny = timeFilters.some(tf => {
        if (tf === 'morning') return h >= 9 && h < 12;
        if (tf === 'afternoon') return h >= 12 && h < 16;
        if (tf === 'evening') return h >= 16;
        return false;
      });
      if (!matchesAny) return false;
    }
    return true;
  });

  // Group filtered slots by group_number
  const groupedSlots = filteredSlots.reduce((acc, slot) => {
    if (!acc[slot.group_number]) {
      acc[slot.group_number] = { time_slot: slot.time_slot, slots: [] };
    }
    acc[slot.group_number].slots.push(slot);
    return acc;
  }, {} as Record<number, { time_slot: string; slots: Slot[] }>);

  const totalSlots = slots.length;
  const bookedSlots = slots.filter(s => s.is_booked).length;
  const availableSlots = totalSlots - bookedSlots;

  if (interviewsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (interviews.length === 0) {
    return (
      <div className="min-h-screen flex flex-col">
        <main className="flex-1 flex items-center justify-center p-4">
          <Card className="max-w-md w-full text-center">
            <CardContent className="pt-8 pb-8">
              <Calendar className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <h2 className="text-xl font-semibold mb-2">No Active Interviews</h2>
              <p className="text-muted-foreground mb-6">
                There are no interviews scheduled at the moment. Please check back later.
              </p>
              <Button variant="outline" onClick={() => navigate('/')}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Go Back
              </Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  // Step 1: Interview selection
  if (!selectedInterview) {
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-background to-primary/5">
        <header className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-10">
          <div className="container py-4">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold">Select Interview</h1>
                <p className="text-muted-foreground text-sm">Choose the interview you want to book a slot for</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 container py-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {interviews.map((interview) => (
              <Card
                key={interview.id}
                className="glass-card cursor-pointer hover:border-primary/40 hover:shadow-lg transition-all duration-200 group"
                onClick={() => setSelectedInterview(interview)}
              >
                <CardContent className="p-6">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Briefcase className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">{interview.title}</h3>
                  <div className="space-y-1.5 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(interview.interview_date).toLocaleDateString('en-US', {
                        weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
                      })}
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5" />
                      {interview.start_time} – {interview.end_time}
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="h-3.5 w-3.5" />
                      {interview.panels} Panels · {interview.slot_duration} min slots
                    </div>
                  </div>
                  <Button className="w-full mt-4 gap-2">
                    Select & Book
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // Step 2: Slot selection (after choosing interview)
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-background to-primary/5">
      <header className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={() => setSelectedInterview(null)}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold">{selectedInterview.title}</h1>
                <p className="text-muted-foreground text-sm">
                  {new Date(selectedInterview.interview_date).toLocaleDateString('en-US', {
                    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
                  })}
                </p>
              </div>
            </div>
            <Button variant="hero" onClick={() => setIsWalkinDialogOpen(true)} className="gap-2">
              <UserPlus className="h-4 w-4" />
              Walk-In
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 container py-8">
        {slotsLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <>
            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
              <Card className="glass-card">
                <CardContent className="flex items-center gap-4 p-4">
                  <div className="p-3 rounded-lg bg-primary/10"><Clock className="h-5 w-5 text-primary" /></div>
                  <div>
                    <p className="text-sm text-muted-foreground">Time</p>
                    <p className="font-semibold">{selectedInterview.start_time} - {selectedInterview.end_time}</p>
                  </div>
                </CardContent>
              </Card>
              <Card className="glass-card">
                <CardContent className="flex items-center gap-4 p-4">
                  <div className="p-3 rounded-lg bg-success/10"><Check className="h-5 w-5 text-success" /></div>
                  <div>
                    <p className="text-sm text-muted-foreground">Available</p>
                    <p className="font-semibold text-success">{availableSlots} slots</p>
                  </div>
                </CardContent>
              </Card>
              <Card className="glass-card">
                <CardContent className="flex items-center gap-4 p-4">
                  <div className="p-3 rounded-lg bg-destructive/10"><Users className="h-5 w-5 text-destructive" /></div>
                  <div>
                    <p className="text-sm text-muted-foreground">Booked</p>
                    <p className="font-semibold">{bookedSlots} / {totalSlots}</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Filters */}
            <SlotFilters
              statusFilters={statusFilters}
              timeFilters={timeFilters}
              onStatusChange={setStatusFilters}
              onTimeChange={setTimeFilters}
              filteredCount={filteredSlots.length}
              totalCount={totalSlots}
            />

            {/* Legend */}
            <div className="flex items-center gap-6 mb-6">
              <div className="flex items-center gap-2"><div className="w-4 h-4 rounded bg-success"></div><span className="text-sm text-muted-foreground">Available</span></div>
              <div className="flex items-center gap-2"><div className="w-4 h-4 rounded bg-destructive"></div><span className="text-sm text-muted-foreground">Booked</span></div>
              <div className="flex items-center gap-2"><div className="w-4 h-4 rounded bg-primary"></div><span className="text-sm text-muted-foreground">Selected</span></div>
            </div>

            {/* Slot Grid */}
            <div className="space-y-4">
              {Object.entries(groupedSlots).map(([groupNum, group]) => (
                <Card key={groupNum} className="glass-card">
                  <CardHeader className="py-3 px-4 border-b border-border">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base font-medium">Slot {groupNum}</CardTitle>
                      <span className="text-sm text-muted-foreground">{group.time_slot}</span>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4">
                    <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                      {group.slots.map((slot) => (
                        <button
                          key={slot.id}
                          onClick={() => handleSlotClick(slot)}
                          disabled={slot.is_booked}
                          className={cn(
                            'p-3 rounded-lg font-medium text-sm transition-all duration-200',
                            'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
                            slot.is_booked
                              ? 'bg-destructive/10 text-destructive cursor-not-allowed'
                              : selectedSlot?.id === slot.id
                                ? 'bg-primary text-primary-foreground shadow-lg scale-105'
                                : 'bg-success/10 text-success hover:bg-success/20 cursor-pointer'
                          )}
                        >
                          {groupNum}{slot.panel}
                        </button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </main>

      <Footer />

      {/* Booking Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Book Interview Slot</DialogTitle>
            <DialogDescription>
              {selectedSlot && (
                <span className="block mt-2 p-3 rounded-lg bg-muted">
                  <strong>Seat:</strong> {selectedSlot.group_number}{selectedSlot.panel} &nbsp;|&nbsp; 
                  <strong>Time:</strong> {selectedSlot.time_slot}
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="student_name">Full Name</Label>
              <Input id="student_name" name="student_name" placeholder="Enter your full name" value={formData.student_name} onChange={handleInputChange} />
              {errors.student_name && <p className="text-sm text-destructive">{errors.student_name}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="student_email">Email</Label>
              <Input id="student_email" name="student_email" type="email" placeholder="you@example.com" value={formData.student_email} onChange={handleInputChange} />
              {errors.student_email && <p className="text-sm text-destructive">{errors.student_email}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="student_phone">Phone Number</Label>
              <Input id="student_phone" name="student_phone" type="tel" placeholder="Your phone number" value={formData.student_phone} onChange={handleInputChange} />
              {errors.student_phone && <p className="text-sm text-destructive">{errors.student_phone}</p>}
            </div>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setIsDialogOpen(false)} className="flex-1">Cancel</Button>
            <Button onClick={handleBooking} disabled={isSubmitting} className="flex-1">
              {isSubmitting ? 'Booking...' : 'Confirm Booking'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Walk-in Dialog */}
      <Dialog open={isWalkinDialogOpen} onOpenChange={setIsWalkinDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Walk-In Registration</DialogTitle>
            <DialogDescription>Register as a walk-in candidate for {selectedInterview.title}.</DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="walkin_name">Full Name</Label>
              <Input id="walkin_name" name="student_name" placeholder="Enter your full name" value={formData.student_name} onChange={handleInputChange} />
              {errors.student_name && <p className="text-sm text-destructive">{errors.student_name}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="walkin_email">Email</Label>
              <Input id="walkin_email" name="student_email" type="email" placeholder="you@example.com" value={formData.student_email} onChange={handleInputChange} />
              {errors.student_email && <p className="text-sm text-destructive">{errors.student_email}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="walkin_phone">Phone Number</Label>
              <Input id="walkin_phone" name="student_phone" type="tel" placeholder="Your phone number" value={formData.student_phone} onChange={handleInputChange} />
              {errors.student_phone && <p className="text-sm text-destructive">{errors.student_phone}</p>}
            </div>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setIsWalkinDialogOpen(false)} className="flex-1">Cancel</Button>
            <Button onClick={handleWalkin} disabled={isSubmitting || availableSlots === 0} className="flex-1">
              {isSubmitting ? 'Registering...' : 'Register Walk-In'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StudentBooking;
