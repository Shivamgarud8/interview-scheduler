import { Sun, Sunrise, Moon } from 'lucide-react';
import { cn } from '@/lib/utils';

export type StatusFilter = 'all' | 'available' | 'booked';
export type TimeFilter = 'morning' | 'afternoon' | 'evening';

interface SlotFiltersProps {
  statusFilters: StatusFilter[];
  timeFilters: TimeFilter[];
  onStatusChange: (filters: StatusFilter[]) => void;
  onTimeChange: (filters: TimeFilter[]) => void;
  filteredCount: number;
  totalCount: number;
}

const statusOptions: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'available', label: 'Available Only' },
  { value: 'booked', label: 'Booked Only' },
];

const timeOptions: { value: TimeFilter; label: string; icon: React.ElementType }[] = [
  { value: 'morning', label: 'Morning', icon: Sunrise },
  { value: 'afternoon', label: 'Afternoon', icon: Sun },
  { value: 'evening', label: 'Evening', icon: Moon },
];

const SlotFilters = ({
  statusFilters,
  timeFilters,
  onStatusChange,
  onTimeChange,
  filteredCount,
  totalCount,
}: SlotFiltersProps) => {

  const toggleStatus = (value: StatusFilter) => {
    if (value === 'all') {
      onStatusChange(['all']);
      return;
    }
    let next = statusFilters.filter(f => f !== 'all');
    if (next.includes(value)) {
      next = next.filter(f => f !== value);
    } else {
      next.push(value);
    }
    onStatusChange(next.length === 0 ? ['all'] : next);
  };

  const toggleTime = (value: TimeFilter) => {
    let next = [...timeFilters];
    if (next.includes(value)) {
      next = next.filter(f => f !== value);
    } else {
      next.push(value);
    }
    onTimeChange(next);
  };

  const pill = (active: boolean) =>
    cn(
      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer select-none border',
      active
        ? 'bg-primary text-primary-foreground border-primary shadow-sm'
        : 'bg-background text-muted-foreground border-border hover:border-primary/40 hover:text-foreground'
    );

  return (
    <div className="space-y-3 mb-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mr-1">Status:</span>
        {statusOptions.map(opt => (
          <button key={opt.value} className={pill(statusFilters.includes(opt.value))} onClick={() => toggleStatus(opt.value)}>
            {opt.label}
          </button>
        ))}

        <span className="mx-2 h-5 w-px bg-border hidden sm:block" />

        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mr-1">Time:</span>
        {timeOptions.map(opt => {
          const Icon = opt.icon;
          return (
            <button key={opt.value} className={pill(timeFilters.includes(opt.value))} onClick={() => toggleTime(opt.value)}>
              <Icon className="h-3 w-3" />
              {opt.label}
            </button>
          );
        })}
      </div>

      {!(statusFilters.includes('all') && timeFilters.length === 0) && (
        <p className="text-xs text-muted-foreground">
          Showing <span className="font-semibold text-foreground">{filteredCount}</span> of{' '}
          <span className="font-semibold text-foreground">{totalCount}</span> slots
        </p>
      )}
    </div>
  );
};

export default SlotFilters;
