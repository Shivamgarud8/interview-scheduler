import { useState } from 'react';
import { User, Mail, Phone, Send, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { BookingFormData } from '@/types/interview';
import { toast } from '@/hooks/use-toast';

interface BookingFormProps {
  selectedSeat: { slotId: string; panel: string } | null;
  onSubmit: (data: BookingFormData) => void;
  onWalkin: (data: BookingFormData) => void;
  isSubmitting?: boolean;
}

const BookingForm = ({ selectedSeat, onSubmit, onWalkin, isSubmitting }: BookingFormProps) => {
  const [formData, setFormData] = useState<BookingFormData>({
    studentName: '',
    studentEmail: '',
    studentPhone: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const validateForm = (): boolean => {
    if (!formData.studentName.trim()) {
      toast({ title: 'Error', description: 'Please enter your name', variant: 'destructive' });
      return false;
    }
    if (!formData.studentEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.studentEmail)) {
      toast({ title: 'Error', description: 'Please enter a valid email', variant: 'destructive' });
      return false;
    }
    if (!formData.studentPhone.trim() || formData.studentPhone.length < 10) {
      toast({ title: 'Error', description: 'Please enter a valid phone number', variant: 'destructive' });
      return false;
    }
    return true;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    if (!selectedSeat) {
      toast({ title: 'Error', description: 'Please select a seat first', variant: 'destructive' });
      return;
    }
    onSubmit(formData);
  };

  const handleWalkin = () => {
    if (!validateForm()) return;
    onWalkin(formData);
  };

  return (
    <div className="glass-card p-6 animate-slide-up">
      <h3 className="text-lg font-semibold mb-4">Book Your Slot</h3>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="studentName" className="flex items-center gap-2">
            <User className="h-4 w-4" />
            Full Name
          </Label>
          <Input
            id="studentName"
            name="studentName"
            placeholder="Enter your full name"
            value={formData.studentName}
            onChange={handleChange}
            className="h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="studentEmail" className="flex items-center gap-2">
            <Mail className="h-4 w-4" />
            Email Address
          </Label>
          <Input
            id="studentEmail"
            name="studentEmail"
            type="email"
            placeholder="you@email.com"
            value={formData.studentEmail}
            onChange={handleChange}
            className="h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="studentPhone" className="flex items-center gap-2">
            <Phone className="h-4 w-4" />
            Phone Number
          </Label>
          <Input
            id="studentPhone"
            name="studentPhone"
            type="tel"
            placeholder="+91 98765 43210"
            value={formData.studentPhone}
            onChange={handleChange}
            className="h-11"
          />
        </div>

        {selectedSeat && (
          <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 text-sm">
            <p className="font-medium text-primary">Selected:</p>
            <p className="text-muted-foreground">
              Slot #{selectedSeat.slotId.split('-')[1]} • Panel {selectedSeat.panel}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-3 pt-2">
          <Button 
            type="submit" 
            size="lg" 
            className="w-full"
            disabled={!selectedSeat || isSubmitting}
          >
            <Send className="h-4 w-4" />
            {isSubmitting ? 'Booking...' : 'Book Slot'}
          </Button>
          
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">or</span>
            </div>
          </div>

          <Button 
            type="button" 
            variant="outline" 
            size="lg"
            className="w-full"
            onClick={handleWalkin}
            disabled={isSubmitting}
          >
            <UserPlus className="h-4 w-4" />
            Register as Walk-in
          </Button>
        </div>
      </form>
    </div>
  );
};

export default BookingForm;
