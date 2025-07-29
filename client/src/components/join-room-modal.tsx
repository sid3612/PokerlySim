import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserPlus } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface JoinRoomModalProps {
  roomId: string;
  roomName: string;
  isOpen: boolean;
  onSuccess: (participant: any) => void;
  onError: () => void;
}

export function JoinRoomModal({ roomId, roomName, isOpen, onSuccess, onError }: JoinRoomModalProps) {
  const [participantName, setParticipantName] = useState("");
  const { toast } = useToast();

  const joinRoomMutation = useMutation({
    mutationFn: async (data: { roomId: string; participantName: string }) => {
      const response = await apiRequest("POST", `/api/rooms/${data.roomId}/join`, {
        participantName: data.participantName,
      });
      return response.json();
    },
    onSuccess: (data) => {
      // Store participant info in localStorage for the room
      localStorage.setItem(`participant_${data.room.id}`, JSON.stringify(data.participant));
      onSuccess(data.participant);
      toast({
        title: "Успешно присоединились",
        description: `Добро пожаловать в комнату "${roomName}"`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка присоединения",
        description: error.message || "Не удалось присоединиться к комнате",
        variant: "destructive",
      });
      onError();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!participantName.trim()) {
      toast({
        title: "Введите имя",
        description: "Имя участника обязательно для входа в комнату",
        variant: "destructive",
      });
      return;
    }

    joinRoomMutation.mutate({
      roomId,
      participantName: participantName.trim(),
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent className="max-w-md mx-4 w-full max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="w-5 h-5" />
            Присоединение к комнате
          </DialogTitle>
          <DialogDescription>
            Введите ваше имя для участия в голосовании в комнате "{roomName}"
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="participant-name" className="block text-sm font-medium text-gray-700 mb-2">
              Ваше имя
            </label>
            <Input
              id="participant-name"
              type="text"
              placeholder="Введите ваше имя"
              value={participantName}
              onChange={(e) => setParticipantName(e.target.value)}
              disabled={joinRoomMutation.isPending}
              className="border-2 border-purple-200 focus:border-purple-primary"
              autoFocus
            />
          </div>

          <div className="flex flex-col gap-3">
            <Button
              type="submit"
              disabled={joinRoomMutation.isPending || !participantName.trim()}
              className="w-full bg-purple-primary hover:bg-purple-600 text-white"
            >
              {joinRoomMutation.isPending ? "Присоединение..." : "Присоединиться"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onError}
              disabled={joinRoomMutation.isPending}
              className="w-full"
            >
              Отмена
            </Button>
          </div>
        </form>

        <div className="text-center">
          <p className="text-xs text-gray-500">
            Room ID: <span className="font-mono font-semibold">{roomId}</span>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}