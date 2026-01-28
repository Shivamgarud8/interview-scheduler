import { Clock, Users, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Slot } from '@/types/interview';
import { cn } from '@/lib/utils';

interface SlotCardProps {
  slot: Slot;
  onSelectSeat: (slotId: string, panel: string) => void;
  selectedSeat?: { slotId: string; panel: string } | null;
}

const SlotCard = ({ slot, onSelectSeat, selectedSeat }: SlotCardProps) => {
  const statusClass = slot.availableSeats === 0 
    ? 'slot-full' 
    : slot.availableSeats <= 2 
      ? 'slot-booked' 
      : 'slot-available';

  const statusLabel = slot.availableSeats === 0 
    ? 'Full' 
    : slot.availableSeats <= 2 
      ? 'Almost Full' 
      : 'Available';

  const statusVariant = slot.availableSeats === 0 
    ? 'destructive' 
    : slot.availableSeats <= 2 
      ? 'warning' 
      : 'success';

  return (
    <div className={cn("slot-card animate-scale-in", statusClass)}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold">
            {slot.groupNumber}
          </div>
          <div>
            <div className="flex items-center gap-2 text-sm font-medium">
              <Clock className="h-4 w-4 text-muted-foreground" />
              {slot.timeSlot}
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
              <Users className="h-3 w-3" />
              {slot.availableSeats} of {slot.totalSeats} available
            </div>
          </div>
        </div>
        <Badge 
          variant={statusVariant === 'success' ? 'default' : statusVariant === 'warning' ? 'secondary' : 'destructive'}
          className={cn(
            statusVariant === 'success' && 'bg-success text-success-foreground',
            statusVariant === 'warning' && 'bg-warning text-warning-foreground'
          )}
        >
          {statusLabel}
        </Badge>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {slot.panels.map((panelSeat) => {
          const isSelected = selectedSeat?.slotId === slot.id && selectedSeat?.panel === panelSeat.panel;
          
          return (
            <Button
              key={panelSeat.panel}
              variant={panelSeat.isBooked ? "secondary" : isSelected ? "default" : "outline"}
              size="sm"
              disabled={panelSeat.isBooked}
              onClick={() => onSelectSeat(slot.id, panelSeat.panel)}
              className={cn(
                "relative h-12 flex-col gap-0.5 transition-all",
                panelSeat.isBooked && "opacity-50 cursor-not-allowed",
                isSelected && "ring-2 ring-primary ring-offset-2"
              )}
            >
              <span className="text-xs font-bold">Panel {panelSeat.panel}</span>
              <span className="text-[10px] flex items-center gap-1">
                {panelSeat.isBooked ? (
                  <>
                    <X className="h-3 w-3" /> Booked
                  </>
                ) : isSelected ? (
                  <>
                    <Check className="h-3 w-3" /> Selected
                  </>
                ) : (
                  'Open'
                )}
              </span>
            </Button>
          );
        })}
      </div>
    </div>
  );
};

export default SlotCard;
