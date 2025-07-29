import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface VotingCardsProps {
  selectedCard: string | null;
  onCardSelect: (value: string) => void;
  disabled: boolean;
  preset: string;
}

const FIBONACCI_SEQUENCE = ["1", "2", "3", "5", "8", "13", "21", "34", "55", "?"];
const LINEAR_SEQUENCE = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];
const TSHIRT_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

export function VotingCards({ selectedCard, onCardSelect, disabled, preset }: VotingCardsProps) {
  const getSequence = () => {
    switch (preset) {
      case "linear":
        return LINEAR_SEQUENCE;
      case "tshirt":
        return TSHIRT_SIZES;
      default:
        return FIBONACCI_SEQUENCE;
    }
  };

  const sequence = getSequence();

  return (
    <Card className="bg-white/10 border-white/20 mb-8">
      <CardContent className="p-8">
        <div className="grid grid-cols-4 md:grid-cols-10 gap-4 justify-items-center">
          {sequence.map((value) => (
            <div
              key={value}
              className={cn(
                "voting-card bg-white rounded-lg p-4 w-16 h-20 flex items-center justify-center font-bold text-xl text-gray-800 card-shadow",
                selectedCard === value && "selected",
                disabled && "disabled"
              )}
              onClick={() => !disabled && onCardSelect(value)}
            >
              {value}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
