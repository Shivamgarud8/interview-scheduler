import { Filter, Sun, Sunset, CheckCircle, List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SlotFilter } from '@/types/interview';
import { cn } from '@/lib/utils';

interface SlotFiltersProps {
  activeFilter: SlotFilter['type'];
  onFilterChange: (filter: SlotFilter['type']) => void;
}

const filters: { type: SlotFilter['type']; label: string; icon: React.ComponentType<any> }[] = [
  { type: 'all', label: 'All Slots', icon: List },
  { type: 'available', label: 'Available', icon: CheckCircle },
  { type: 'morning', label: 'Morning', icon: Sun },
  { type: 'afternoon', label: 'Afternoon', icon: Sunset },
];

const SlotFilters = ({ activeFilter, onFilterChange }: SlotFiltersProps) => {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Filter className="h-4 w-4" />
        <span className="hidden sm:inline">Filter:</span>
      </div>
      {filters.map((filter) => {
        const Icon = filter.icon;
        const isActive = activeFilter === filter.type;
        
        return (
          <Button
            key={filter.type}
            variant={isActive ? "default" : "outline"}
            size="sm"
            onClick={() => onFilterChange(filter.type)}
            className={cn(
              "transition-all",
              isActive && "shadow-md"
            )}
          >
            <Icon className="h-4 w-4" />
            <span className="hidden sm:inline">{filter.label}</span>
          </Button>
        );
      })}
    </div>
  );
};

export default SlotFilters;
