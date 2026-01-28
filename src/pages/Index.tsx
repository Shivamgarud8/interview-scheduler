import { Calendar, Users, CheckCircle, Clock, ArrowRight, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import Header from '@/components/Header';
import StatCard from '@/components/StatCard';
import { mockInterview, generateMockSlots, mockBookings } from '@/lib/mock-data';

const Index = () => {
  const slots = generateMockSlots();
  const totalBookings = slots.reduce((acc, slot) => acc + slot.bookedSeats, 0);
  const totalAvailable = slots.reduce((acc, slot) => acc + slot.availableSeats, 0);
  const walkinCount = mockBookings.filter(b => b.isWalkin).length;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container py-8">
        {/* Hero Section */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border border-primary/20 p-8 md:p-12 mb-8 animate-fade-in">
          <div className="absolute inset-0 bg-grid-pattern opacity-5" />
          <div className="relative z-10 max-w-2xl">
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
              Welcome to <span className="gradient-text">SlotBook</span>
            </h1>
            <p className="text-lg text-muted-foreground mb-6">
              Streamline your interview scheduling with real-time slot management, 
              instant bookings, and automated confirmations.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" variant="hero">
                <Link to="/book">
                  Book Interview Slot
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="hero-outline">
                <Link to="/admin">
                  Admin Dashboard
                </Link>
              </Button>
            </div>
          </div>
          
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-48 h-48 bg-primary/5 rounded-full blur-2xl" />
        </section>

        {/* Stats Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            title="Total Slots"
            value={mockInterview.totalSlots}
            subtitle={`${slots.length} time groups`}
            icon={Calendar}
            variant="primary"
          />
          <StatCard
            title="Bookings"
            value={totalBookings}
            subtitle="Confirmed"
            icon={CheckCircle}
            variant="success"
            trend={{ value: 12, isPositive: true }}
          />
          <StatCard
            title="Available"
            value={totalAvailable}
            subtitle="Open seats"
            icon={Clock}
            variant="warning"
          />
          <StatCard
            title="Walk-ins"
            value={walkinCount}
            subtitle="Registered"
            icon={UserPlus}
          />
        </section>

        {/* Active Interview Card */}
        <section className="mb-8">
          <h2 className="text-xl font-semibold mb-4">Active Interview</h2>
          <div className="glass-card p-6 animate-slide-up">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg">
                  <Users className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">{mockInterview.title}</h3>
                  <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      {new Date(mockInterview.interviewDate).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      {mockInterview.startTime} - {mockInterview.endTime}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="text-right hidden sm:block">
                  <p className="text-2xl font-bold">{totalAvailable}</p>
                  <p className="text-xs text-muted-foreground">seats available</p>
                </div>
                <Button asChild>
                  <Link to="/book">
                    Book Now
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>

            {/* Progress bar */}
            <div className="mt-6">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-muted-foreground">Booking Progress</span>
                <span className="font-medium">{Math.round((totalBookings / (totalBookings + totalAvailable)) * 100)}%</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-primary to-primary/70 rounded-full transition-all duration-500"
                  style={{ width: `${(totalBookings / (totalBookings + totalAvailable)) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Quick Links */}
        <section>
          <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Link to="/book" className="group">
              <div className="stat-card h-full hover:border-primary/30 transition-all duration-300">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                    <Calendar className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-semibold">Book a Slot</p>
                    <p className="text-sm text-muted-foreground">Select your interview time</p>
                  </div>
                </div>
              </div>
            </Link>

            <Link to="/admin" className="group">
              <div className="stat-card h-full hover:border-primary/30 transition-all duration-300">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success/10 text-success group-hover:bg-success group-hover:text-success-foreground transition-all duration-300">
                    <Users className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-semibold">Admin Panel</p>
                    <p className="text-sm text-muted-foreground">Manage interviews</p>
                  </div>
                </div>
              </div>
            </Link>

            <Link to="/interviews" className="group">
              <div className="stat-card h-full hover:border-primary/30 transition-all duration-300">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-warning/10 text-warning group-hover:bg-warning group-hover:text-warning-foreground transition-all duration-300">
                    <CheckCircle className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-semibold">View Interviews</p>
                    <p className="text-sm text-muted-foreground">All scheduled interviews</p>
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Index;
