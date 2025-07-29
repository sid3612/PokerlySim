import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface ResultsModalProps {
  results: {
    median: number;
    average: number;
    participantVotes: Array<{
      participantName: string;
      value: string;
    }>;
  };
  onClose: () => void;
  onNewRound: () => void;
  canStartNewRound: boolean;
}

export function ResultsModal({ results, onClose, onNewRound, canStartNewRound }: ResultsModalProps) {
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-4 w-full max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl text-center">Результаты голосования</DialogTitle>
        </DialogHeader>

        {/* Results Summary */}
        <div className="space-y-4 mb-6">
          <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
            <span className="font-semibold text-gray-700">Медиана:</span>
            <span className="text-2xl font-bold text-purple-primary">{results.median}</span>
          </div>
          <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
            <span className="font-semibold text-gray-700">Среднее:</span>
            <span className="text-2xl font-bold text-purple-primary">{results.average}</span>
          </div>
        </div>

        {/* Individual Votes */}
        <div className="mb-6">
          <h3 className="font-semibold text-gray-700 mb-3">Голоса участников:</h3>
          <div className="space-y-2">
            {results.participantVotes.map((vote, index) => (
              <div key={index} className="flex justify-between items-center">
                <span className="text-gray-600">{vote.participantName}</span>
                <span className="font-semibold text-lg">{vote.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-4">
          {canStartNewRound && (
            <Button
              onClick={onNewRound}
              className="flex-1 bg-purple-primary hover:bg-purple-600"
            >
              Новый раунд
            </Button>
          )}
          <Button
            onClick={onClose}
            variant="secondary"
            className={canStartNewRound ? "flex-1" : "w-full"}
          >
            Закрыть
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
