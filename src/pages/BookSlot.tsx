import { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Header from '@/components/Header';
import InterviewHeader from '@/components/InterviewHeader';
import SlotFilters from '@/components/SlotFilters';
import SlotCard from '@/components/SlotCard';
import BookingForm from '@/components/BookingForm';
import { mockInterview, generateMockSlots } from '@/lib/mock-data';
import { Slot, SlotFilter, BookingFormData } from '@/types/interview';
import { toast } from '@/hooks/use-toast';

const BookSlot = () => {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [filter, setFilter] = useState<SlotFilter['type']>('all');
  const [selectedSeat, setSelectedSeat] = useState<{ slotId: string; panel: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  useEffect(() => {
    // Initial load
    setSlots(generateMockSlots());

    // Auto-refresh every 5 seconds
    const interval = setInterval(() => {
      setSlots(generateMockSlots());
      setLastRefresh(new Date());
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const handleSelectSeat = (slotId: string, panel: string) => {
    if (selectedSeat?.slotId === slotId && selectedSeat?.panel === panel) {
      setSelectedSeat(null);
    } else {
      setSelectedSeat({ slotId, panel });
    }
  };

  const handleRefresh = () => {
    setSlots(generateMockSlots());
    setLastRefresh(new Date());
    toast({ title: 'Refreshed', description: 'Slot availability updated' });
  };

  const handleBooking = async (data: BookingFormData) => {
    if (!selectedSeat) return;
    
    setIsSubmitting(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    toast({
      title: 'Booking Confirmed! 🎉',
      description: `Your interview is scheduled. Confirmation sent to ${data.studentEmail}`,
    });
    
    setSelectedSeat(null);
    setIsSubmitting(false);
    setSlots(generateMockSlots());
  };

  const handleWalkin = async (data: BookingFormData) => {
    setIsSubmitting(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    toast({
      title: 'Walk-in Registered! 👋',
      description: `You're registered as a walk-in. Details sent to ${data.studentEmail}`,
    });
    
    setIsSubmitting(false);
  };

  const filteredSlots = slots.filter(slot => {
    if (filter === 'all') return true;
    if (filter === 'available') return slot.availableSeats > 0;
    if (filter === 'morning') {
      const hour = parseInt(slot.timeSlot.split(':')[0]);
      return hour < 12;
    }
    if (filter === 'afternoon') {
      const hour = parseInt(slot.timeSlot.split(':')[0]);
      return hour >= 12;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container py-8">
        <InterviewHeader interview={mockInterview} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Slots Section */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <SlotFilters activeFilter={filter} onFilterChange={setFilter} />
              
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground">
                  Last updated: {lastRefresh.toLocaleTimeString()}
                </span>
                <Button variant="outline" size="sm" onClick={handleRefresh}>
                  <RefreshCw className="h-4 w-4" />
                  Refresh
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredSlots.map((slot) => (
                <SlotCard
                  key={slot.id}
                  slot={slot}
                  onSelectSeat={handleSelectSeat}
                  selectedSeat={selectedSeat}
                />
              ))}
            </div>

            {filteredSlots.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <p>No slots match your current filter.</p>
              </div>
            )}
          </div>

          {/* Booking Form Sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-24">
              <BookingForm
                selectedSeat={selectedSeat}
                onSubmit={handleBooking}
                onWalkin={handleWalkin}
                isSubmitting={isSubmitting}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default BookSlot;
