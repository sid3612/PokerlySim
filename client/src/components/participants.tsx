import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Participant, Vote } from "@shared/schema";

interface ParticipantsProps {
  participants: Participant[];
  votes: Vote[];
}

const AVATAR_COLORS = [
  "bg-green-500",
  "bg-blue-500", 
  "bg-purple-500",
  "bg-red-500",
  "bg-yellow-500",
  "bg-indigo-500",
  "bg-pink-500",
  "bg-orange-500",
];

export function Participants({ participants, votes }: ParticipantsProps) {
  return (
    <Card className="mb-8">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800">
            👥 {participants.length} участников
          </h3>
        </div>

        <div className="flex items-center space-x-4 flex-wrap gap-4">
          {participants.map((participant, index) => {
            const hasVoted = votes.some(v => v.participantId === participant.id);
            const avatarColor = AVATAR_COLORS[index % AVATAR_COLORS.length];
            
            return (
              <div key={participant.id} className="flex flex-col items-center space-y-2">
                <div className={cn("participant-avatar text-white", avatarColor)}>
                  {participant.avatar}
                </div>
                <div className="text-xs text-gray-600 text-center max-w-[60px] truncate">
                  {participant.name}
                </div>
                <div
                  className={cn(
                    "w-2 h-2 rounded-full",
                    hasVoted ? "bg-green-500" : "bg-gray-400"
                  )}
                  title={hasVoted ? "Проголосовал" : "Не проголосовал"}
                />
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
