import { Calendar, Clock, Users, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Interview } from '@/types/interview';

interface InterviewHeaderProps {
  interview: Interview;
}

const InterviewHeader = ({ interview }: InterviewHeaderProps) => {
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="glass-card p-6 mb-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-bold tracking-tight">{interview.title}</h1>
            {interview.isActive && (
              <Badge className="bg-success text-success-foreground flex items-center gap-1.5">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success-foreground opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-success-foreground"></span>
                </span>
                Live
              </Badge>
            )}
          </div>
          <p className="text-muted-foreground">
            Select your preferred time slot and panel to book your interview
          </p>
        </div>

        <div className="flex flex-wrap gap-4">
          <div className="flex items-center gap-2 text-sm">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Calendar className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Date</p>
              <p className="font-medium">{formatDate(interview.interviewDate)}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Time</p>
              <p className="font-medium">{interview.startTime} - {interview.endTime}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Panels</p>
              <p className="font-medium">{interview.panels} parallel</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InterviewHeader;
