import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { VotingCards } from "@/components/voting-cards";
import { Participants } from "@/components/participants";
import { ResultsModal } from "@/components/results-modal";
import { RoomSettingsModal } from "@/components/room-settings-modal";
import { JoinRoomModal } from "@/components/join-room-modal";
import { useWebSocket } from "@/hooks/use-websocket";
import { Settings } from "lucide-react";
import type { RoomState } from "@shared/schema";

export default function RoomPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const [participant, setParticipant] = useState<any>(null);
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);

  // Get participant info from localStorage or show join modal
  useEffect(() => {
    if (roomId) {
      const participantData = localStorage.getItem(`participant_${roomId}`);
      if (participantData) {
        setParticipant(JSON.parse(participantData));
      } else {
        // Show join modal if no participant data exists
        setShowJoinModal(true);
      }
    }
  }, [roomId]);

  // WebSocket connection
  const { roomState, sendMessage, isConnected } = useWebSocket(roomId!, participant?.id);

  // Fetch initial room state
  const { data: initialRoomState, isLoading } = useQuery<RoomState>({
    queryKey: ["/api/rooms", roomId],
    enabled: !!roomId,
  });

  const currentRoomState = roomState || initialRoomState;

  const handleCardSelect = (value: string) => {
    if (!currentRoomState?.room.votingInProgress || !participant?.id) return;
    
    setSelectedCard(value);
    sendMessage({
      type: "cast_vote",
      roomId: roomId!,
      participantId: participant.id,
      value,
    });
  };

  const handleShowResults = () => {
    if (!participant?.isFacilitator) return;
    
    console.log("Showing results - current state:", currentRoomState);
    sendMessage({
      type: "show_results",
      roomId: roomId!,
    });
  };

  const handleStartNewRound = () => {
    if (!participant?.isFacilitator) return;
    
    setSelectedCard(null);
    setShowResults(false);
    sendMessage({
      type: "start_new_round",
      roomId: roomId!,
    });
  };

  const handleRevote = () => {
    setSelectedCard(null);
    setShowResults(false);
    // Reset voting state by starting a new round with same round number
    if (participant?.isFacilitator) {
      sendMessage({
        type: "start_new_round",
        roomId: roomId!,
      });
    }
  };

  // Show results when they become available (after facilitator clicks "Show Results")
  useEffect(() => {
    if (currentRoomState && !currentRoomState.room.votingInProgress && currentRoomState.results) {
      setShowResults(true);
    }
  }, [currentRoomState]);

  if (isLoading) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <div className="text-white text-lg">Загрузка...</div>
      </div>
    );
  }

  if (!currentRoomState) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <div className="text-white text-lg">Комната не найдена</div>
      </div>
    );
  }

  // Show join modal if user hasn't joined yet
  if (showJoinModal) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <div className="text-white text-xl mb-4">Присоединение к комнате...</div>
        <JoinRoomModal
          roomId={roomId!}
          roomName={currentRoomState.room.name}
          isOpen={showJoinModal}
          onSuccess={(newParticipant) => {
            setParticipant(newParticipant);
            setShowJoinModal(false);
          }}
          onError={() => {
            // Redirect to landing page if join fails or cancelled
            window.location.href = "/";
          }}
        />
      </div>
    );
  }

  // Don't show room interface if user hasn't joined
  if (!participant) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <div className="text-white text-xl">Загрузка...</div>
      </div>
    );
  }

  const { room, participants, votes } = currentRoomState;
  const onlineParticipants = participants.filter(p => p.isOnline);
  const hasVoted = votes.some(v => v.participantId === participant?.id);

  return (
    <div className="min-h-screen gradient-bg">
      <div className="container mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div className="flex items-center space-x-2 md:space-x-4">
            <Logo className="text-2xl md:text-4xl" />
            <div className="bg-white/20 rounded-lg px-2 py-1 md:px-3">
              <span className="text-white text-xs md:text-sm">{room.name}</span>
            </div>
          </div>
          <div className="flex flex-col md:flex-row md:items-center space-y-2 md:space-y-0 md:space-x-4">
            <div className="text-white text-xs md:text-sm">
              Room ID: {room.id}
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-white hover:text-gray-200 self-start md:self-auto"
              onClick={() => setShowSettings(true)}
            >
              <Settings className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">Настройки комнаты</span>
              <span className="sm:hidden">Настройки</span>
            </Button>
          </div>
        </div>

        {/* Voting Status */}
        <Card className="bg-white/10 border-white/20 mb-8">
          <CardContent className="p-4 text-center">
            <div className="text-white text-lg">
              {room.votingInProgress ? (
                hasVoted ? (
                  "✅ Спасибо, ожидайте завершения голосования"
                ) : (
                  "⏳ Выберите вашу оценку"
                )
              ) : (
                "🎯 Голосование завершено"
              )}
            </div>
          </CardContent>
        </Card>

        {/* Voting Cards */}
        <VotingCards
          selectedCard={selectedCard}
          onCardSelect={handleCardSelect}
          disabled={!room.votingInProgress || hasVoted}
          preset={room.votingPreset}
        />

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row justify-center gap-2 sm:gap-4 mb-8 px-4">
          {participant?.isFacilitator && (
            <Button
              onClick={handleShowResults}
              className="bg-white text-purple-primary hover:bg-gray-50 w-full sm:w-auto"
              disabled={!room.votingInProgress || votes.length === 0}
            >
              Показать результаты
            </Button>
          )}
          <Button
            onClick={handleRevote}
            variant="secondary"
            className="bg-white/20 text-white hover:bg-white/30 w-full sm:w-auto"
            disabled={room.votingInProgress}
          >
            ♻️ Переголосовать
          </Button>
        </div>

        {/* Participants */}
        <Participants participants={onlineParticipants} votes={votes} />

        {/* Footer */}
        <div className="text-center text-white/60 text-sm mt-8">
          2025 © Pokerly team | Где каждый round — это битва взглядов...
        </div>

        {/* Results Modal */}
        {showResults && currentRoomState.results && (
          <ResultsModal
            results={currentRoomState.results}
            onClose={() => setShowResults(false)}
            onNewRound={handleStartNewRound}
            canStartNewRound={participant?.isFacilitator}
          />
        )}

        {/* Room Settings Modal */}
        {showSettings && (
          <RoomSettingsModal
            room={room}
            participants={onlineParticipants}
            isOpen={showSettings}
            onClose={() => setShowSettings(false)}
            canEdit={participant?.isFacilitator}
          />
        )}



        {/* Connection Status */}
        {!isConnected && (
          <div className="fixed top-4 right-4 bg-red-500 text-white px-4 py-2 rounded-lg">
            Подключение потеряно...
          </div>
        )}
      </div>
    </div>
  );
}
