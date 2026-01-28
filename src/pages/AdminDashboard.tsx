import { useState } from 'react';
import { Plus, Download, RefreshCw, Trash2, Calendar, Clock, Users, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import Header from '@/components/Header';
import StatCard from '@/components/StatCard';
import { mockInterview, generateMockSlots, mockBookings } from '@/lib/mock-data';
import { InterviewFormData } from '@/types/interview';
import { toast } from '@/hooks/use-toast';

const AdminDashboard = () => {
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState<InterviewFormData>({
    title: '',
    interviewDate: '',
    startTime: '09:00',
    endTime: '17:00',
    slotDuration: 30,
    panels: 4,
    breakDuration: 5,
  });

  const slots = generateMockSlots();
  const totalBookings = slots.reduce((acc, slot) => acc + slot.bookedSeats, 0);
  const totalAvailable = slots.reduce((acc, slot) => acc + slot.availableSeats, 0);
  const walkinCount = mockBookings.filter(b => b.isWalkin).length;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseInt(value) : value,
    }));
  };

  const handleCreateInterview = async () => {
    setIsCreating(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    toast({
      title: 'Interview Created! 🎉',
      description: `${formData.title} has been scheduled successfully.`,
    });
    
    setIsCreating(false);
  };

  const handleExport = () => {
    toast({
      title: 'Export Started',
      description: 'Your data is being prepared for download.',
    });
  };

  const handleReset = () => {
    toast({
      title: 'System Reset',
      description: 'All data has been cleared.',
      variant: 'destructive',
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container py-8">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
            <p className="text-muted-foreground mt-1">Manage interviews, monitor bookings, and export data</p>
          </div>
          
          <div className="flex flex-wrap gap-3">
            <Dialog>
              <DialogTrigger asChild>
                <Button size="lg" variant="hero">
                  <Plus className="h-4 w-4" />
                  Create Interview
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>Create New Interview</DialogTitle>
                  <DialogDescription>
                    Set up a new interview session with time slots and panels.
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Interview Title</Label>
                    <Input
                      id="title"
                      name="title"
                      placeholder="e.g., Campus Recruitment 2024"
                      value={formData.title}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="interviewDate">Date</Label>
                    <Input
                      id="interviewDate"
                      name="interviewDate"
                      type="date"
                      value={formData.interviewDate}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="startTime">Start Time</Label>
                      <Input
                        id="startTime"
                        name="startTime"
                        type="time"
                        value={formData.startTime}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="endTime">End Time</Label>
                      <Input
                        id="endTime"
                        name="endTime"
                        type="time"
                        value={formData.endTime}
                        onChange={handleInputChange}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="slotDuration">Slot (min)</Label>
                      <Input
                        id="slotDuration"
                        name="slotDuration"
                        type="number"
                        min={10}
                        max={120}
                        value={formData.slotDuration}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="panels">Panels</Label>
                      <Input
                        id="panels"
                        name="panels"
                        type="number"
                        min={1}
                        max={10}
                        value={formData.panels}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="breakDuration">Break (min)</Label>
                      <Input
                        id="breakDuration"
                        name="breakDuration"
                        type="number"
                        min={0}
                        max={30}
                        value={formData.breakDuration}
                        onChange={handleInputChange}
                      />
                    </div>
                  </div>
                </div>

                <Button 
                  className="w-full" 
                  onClick={handleCreateInterview}
                  disabled={isCreating || !formData.title || !formData.interviewDate}
                >
                  {isCreating ? 'Creating...' : 'Create Interview'}
                </Button>
              </DialogContent>
            </Dialog>

            <Button variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4" />
              Export Data
            </Button>

            <AlertDialog>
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
                    This will permanently delete all interviews, slots, and bookings. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleReset} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    Yes, Reset Everything
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            title="Total Interviews"
            value={1}
            icon={Calendar}
            variant="primary"
          />
          <StatCard
            title="Total Bookings"
            value={totalBookings}
            subtitle="Across all slots"
            icon={Users}
            variant="success"
          />
          <StatCard
            title="Available Seats"
            value={totalAvailable}
            icon={Clock}
            variant="warning"
          />
          <StatCard
            title="Walk-ins"
            value={walkinCount}
            icon={Users}
          />
        </div>

        {/* Active Interview Details */}
        <div className="glass-card p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold">Current Interview</h2>
            <Button variant="outline" size="sm">
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Title</p>
              <p className="font-semibold">{mockInterview.title}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Date</p>
              <p className="font-semibold">{new Date(mockInterview.interviewDate).toLocaleDateString()}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Time</p>
              <p className="font-semibold">{mockInterview.startTime} - {mockInterview.endTime}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Configuration</p>
              <p className="font-semibold">{mockInterview.slotDuration}min slots • {mockInterview.panels} panels</p>
            </div>
          </div>

          {/* Booking Progress */}
          <div className="mt-6 pt-6 border-t border-border">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-muted-foreground">Overall Booking Progress</span>
              <span className="font-medium">{totalBookings} / {totalBookings + totalAvailable} seats booked</span>
            </div>
            <div className="h-3 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-primary to-success rounded-full transition-all duration-500"
                style={{ width: `${(totalBookings / (totalBookings + totalAvailable)) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Slot Overview Table */}
        <div className="glass-card overflow-hidden">
          <div className="p-6 border-b border-border">
            <h2 className="text-xl font-semibold">Slot Overview</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-4 font-medium text-muted-foreground">Slot</th>
                  <th className="text-left p-4 font-medium text-muted-foreground">Time</th>
                  <th className="text-left p-4 font-medium text-muted-foreground">Panel A</th>
                  <th className="text-left p-4 font-medium text-muted-foreground">Panel B</th>
                  <th className="text-left p-4 font-medium text-muted-foreground">Panel C</th>
                  <th className="text-left p-4 font-medium text-muted-foreground">Panel D</th>
                  <th className="text-left p-4 font-medium text-muted-foreground">Status</th>
                </tr>
              </thead>
              <tbody>
                {slots.slice(0, 8).map((slot) => (
                  <tr key={slot.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                    <td className="p-4 font-medium">#{slot.groupNumber}</td>
                    <td className="p-4 text-muted-foreground">{slot.timeSlot}</td>
                    {slot.panels.map((panel) => (
                      <td key={panel.panel} className="p-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${
                          panel.isBooked 
                            ? 'bg-destructive/10 text-destructive' 
                            : 'bg-success/10 text-success'
                        }`}>
                          {panel.isBooked ? 'Booked' : 'Open'}
                        </span>
                      </td>
                    ))}
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${
                        slot.availableSeats === 0
                          ? 'bg-destructive/10 text-destructive'
                          : slot.availableSeats <= 2
                            ? 'bg-warning/10 text-warning'
                            : 'bg-success/10 text-success'
                      }`}>
                        {slot.availableSeats}/{slot.totalSeats}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
