import { Calendar, Clock, Users, ArrowRight, CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Header from '@/components/Header';
import { mockInterview, generateMockSlots } from '@/lib/mock-data';

const InterviewList = () => {
  const slots = generateMockSlots();
  const totalBookings = slots.reduce((acc, slot) => acc + slot.bookedSeats, 0);
  const totalAvailable = slots.reduce((acc, slot) => acc + slot.availableSeats, 0);

  // Mock list of interviews (in real app, this would come from API)
  const interviews = [
    {
      ...mockInterview,
      totalBookings,
      totalAvailable,
    },
    {
      id: '2',
      title: 'Tech Lead Interviews - Q1',
      interviewDate: '2024-02-20',
      startTime: '10:00',
      endTime: '16:00',
      slotDuration: 45,
      panels: 2,
      breakDuration: 10,
      totalSlots: 8,
      isActive: false,
      createdAt: new Date().toISOString(),
      totalBookings: 16,
      totalAvailable: 0,
    },
    {
      id: '3',
      title: 'Summer Internship Program',
      interviewDate: '2024-03-01',
      startTime: '09:00',
      endTime: '18:00',
      slotDuration: 20,
      panels: 6,
      breakDuration: 5,
      totalSlots: 24,
      isActive: false,
      createdAt: new Date().toISOString(),
      totalBookings: 0,
      totalAvailable: 144,
    },
  ];

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">All Interviews</h1>
          <p className="text-muted-foreground mt-1">View and manage all scheduled interview sessions</p>
        </div>

        <div className="space-y-4">
          {interviews.map((interview, index) => (
            <div 
              key={interview.id}
              className="glass-card p-6 animate-slide-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className={`flex h-14 w-14 items-center justify-center rounded-xl shadow-lg ${
                    interview.isActive 
                      ? 'bg-primary text-primary-foreground' 
                      : 'bg-muted text-muted-foreground'
                  }`}>
                    <Users className="h-7 w-7" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h2 className="text-lg font-semibold">{interview.title}</h2>
                      {interview.isActive ? (
                        <Badge className="bg-success text-success-foreground flex items-center gap-1.5">
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success-foreground opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-success-foreground"></span>
                          </span>
                          Live
                        </Badge>
                      ) : interview.totalAvailable === 0 ? (
                        <Badge variant="secondary" className="flex items-center gap-1">
                          <CheckCircle className="h-3 w-3" />
                          Completed
                        </Badge>
                      ) : (
                        <Badge variant="outline">Upcoming</Badge>
                      )}
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="h-4 w-4" />
                        {formatDate(interview.interviewDate)}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-4 w-4" />
                        {interview.startTime} - {interview.endTime}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Users className="h-4 w-4" />
                        {interview.panels} panels
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  {/* Stats */}
                  <div className="flex gap-6">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-success">{interview.totalBookings}</p>
                      <p className="text-xs text-muted-foreground">Booked</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold">{interview.totalAvailable}</p>
                      <p className="text-xs text-muted-foreground">Available</p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    {interview.isActive && (
                      <Button asChild>
                        <Link to="/book">
                          Book Slot
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </Button>
                    )}
                    <Button variant="outline" asChild>
                      <Link to="/admin">
                        Details
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>

              {/* Progress bar */}
              <div className="mt-4 pt-4 border-t border-border">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-muted-foreground">Capacity</span>
                  <span className="font-medium">
                    {Math.round((interview.totalBookings / (interview.totalBookings + interview.totalAvailable || 1)) * 100)}% filled
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-500 ${
                      interview.totalAvailable === 0 
                        ? 'bg-muted-foreground' 
                        : 'bg-gradient-to-r from-primary to-primary/70'
                    }`}
                    style={{ 
                      width: `${(interview.totalBookings / (interview.totalBookings + interview.totalAvailable || 1)) * 100}%` 
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default InterviewList;
