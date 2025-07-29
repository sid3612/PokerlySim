import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Copy, Users, Settings } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Room, Participant } from "@shared/schema";

interface RoomSettingsModalProps {
  room: Room;
  participants: Participant[];
  isOpen: boolean;
  onClose: () => void;
  canEdit: boolean;
}

export function RoomSettingsModal({ room, participants, isOpen, onClose, canEdit }: RoomSettingsModalProps) {
  const { toast } = useToast();

  const copyRoomId = () => {
    navigator.clipboard.writeText(room.id);
    toast({
      title: "ID комнаты скопирован",
      description: `${room.id} скопирован в буфер обмена`,
    });
  };

  const copyRoomLink = () => {
    const link = `${window.location.origin}/room/${room.id}`;
    navigator.clipboard.writeText(link);
    toast({
      title: "Ссылка скопирована",
      description: "Ссылка на комнату скопирована в буфер обмена",
    });
  };

  const getPresetName = (preset: string) => {
    switch (preset) {
      case "fibonacci":
        return "Последовательность Фибоначчи";
      case "linear":
        return "Линейная последовательность";
      case "tshirt":
        return "Размеры футболок";
      default:
        return preset;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Настройки комнаты
          </DialogTitle>
          <DialogDescription>
            Управление настройками и участниками комнаты
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Room Info */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="room-name">Название комнаты</Label>
              <Input
                id="room-name"
                value={room.name}
                disabled={!canEdit}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="room-id">ID комнаты</Label>
              <div className="flex gap-2 mt-1">
                <Input
                  id="room-id"
                  value={room.id}
                  disabled
                  className="flex-1"
                />
                <Button
                  onClick={copyRoomId}
                  variant="outline"
                  size="sm"
                  className="px-3"
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div>
              <Label htmlFor="voting-preset">Пресет голосования</Label>
              <Select value={room.votingPreset} disabled={!canEdit}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fibonacci">Последовательность Фибоначчи</SelectItem>
                  <SelectItem value="linear">Линейная последовательность</SelectItem>
                  <SelectItem value="tshirt">Размеры футболок</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Participants */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Users className="w-4 h-4" />
              <Label>Участники ({participants.length})</Label>
            </div>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {participants.map((participant) => (
                <div
                  key={participant.id}
                  className="flex items-center justify-between p-2 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-purple-500 text-white rounded-full flex items-center justify-center text-xs font-semibold">
                      {participant.avatar}
                    </div>
                    <span className="text-sm">{participant.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {participant.isFacilitator && (
                      <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
                        Фасилитатор
                      </span>
                    )}
                    <div
                      className={`w-2 h-2 rounded-full ${
                        participant.isOnline ? "bg-green-500" : "bg-gray-400"
                      }`}
                      title={participant.isOnline ? "Онлайн" : "Оффлайн"}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button
              onClick={copyRoomLink}
              variant="outline"
              className="flex-1"
            >
              Копировать ссылку
            </Button>
            <Button
              onClick={onClose}
              className="flex-1 bg-purple-primary hover:bg-purple-600"
            >
              Закрыть
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}