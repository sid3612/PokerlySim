import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Logo } from "@/components/logo";

export default function LandingPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // Create room state
  const [roomName, setRoomName] = useState("");
  const [facilitatorName, setFacilitatorName] = useState("");
  const [votingPreset, setVotingPreset] = useState("fibonacci");
  const [isFacilitator, setIsFacilitator] = useState(true);

  // Join room state
  const [joinRoomId, setJoinRoomId] = useState("");
  const [participantName, setParticipantName] = useState("");

  const createRoomMutation = useMutation({
    mutationFn: async (data: {
      name: string;
      facilitatorName: string;
      votingPreset: string;
      isFacilitator: boolean;
    }) => {
      const response = await apiRequest("POST", "/api/rooms", data);
      return response.json();
    },
    onSuccess: (data) => {
      // Store participant info in localStorage for the room
      localStorage.setItem(`participant_${data.room.id}`, JSON.stringify(data.facilitator));
      setLocation(`/room/${data.room.id}`);
    },
    onError: (error) => {
      toast({
        title: "Ошибка создания комнаты",
        description: error.message,
        variant: "destructive",
      });
    },
  });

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
      setLocation(`/room/${data.room.id}`);
    },
    onError: (error) => {
      toast({
        title: "Ошибка присоединения к комнате",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomName.trim() || !facilitatorName.trim()) {
      toast({
        title: "Заполните все поля",
        description: "Название комнаты и ваше имя обязательны",
        variant: "destructive",
      });
      return;
    }

    createRoomMutation.mutate({
      name: roomName,
      facilitatorName: facilitatorName,
      votingPreset,
      isFacilitator,
    });
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinRoomId.trim() || !participantName.trim()) {
      toast({
        title: "Заполните все поля",
        description: "ID комнаты и ваше имя обязательны",
        variant: "destructive",
      });
      return;
    }

    joinRoomMutation.mutate({
      roomId: joinRoomId.toUpperCase(),
      participantName,
    });
  };

  return (
    <div className="min-h-screen gradient-bg">
      <div className="container mx-auto px-4 py-12">
        {/* Logo */}
        <div className="text-center mb-16">
          <Logo className="mx-auto mb-4" />
          <div className="text-white/80 text-lg mb-2">
            Добро пожаловать в Pokerly!
          </div>
          <div className="text-white/60 text-base max-w-md mx-auto">
            Где даже продакт поймёт, почему эта «мелочь» на пару часов тянет на 13 story points.
          </div>
          <div className="text-white/40 text-sm mt-4">
            2025 © Pokerly team | Планы по всем правилам планирования
          </div>
        </div>

        {/* Create/Join Forms */}
        <div className="max-w-4xl mx-auto">
          <div className="grid md:grid-cols-2 gap-8">
            {/* Create Room */}
            <Card className="card-shadow">
              <CardContent className="p-8">
                <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
                  СОЗДАТЬ КОМНАТУ
                </h2>
                <form onSubmit={handleCreateRoom} className="space-y-4">
                  <Input
                    placeholder="Название комнаты"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    className="border-2 border-purple-200 focus:border-purple-primary"
                    disabled={createRoomMutation.isPending}
                  />
                  <Input
                    placeholder="Ваше имя"
                    value={facilitatorName}
                    onChange={(e) => setFacilitatorName(e.target.value)}
                    className="border-2 border-purple-200 focus:border-purple-primary"
                    disabled={createRoomMutation.isPending}
                  />
                  <Select
                    value={votingPreset}
                    onValueChange={setVotingPreset}
                    disabled={createRoomMutation.isPending}
                  >
                    <SelectTrigger className="border-2 border-purple-200 focus:border-purple-primary">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fibonacci">Fibonacci sequence</SelectItem>
                      <SelectItem value="linear">Linear sequence</SelectItem>
                      <SelectItem value="tshirt">T-shirt sizes</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="facilitator"
                        checked={isFacilitator}
                        onCheckedChange={(checked) => setIsFacilitator(checked as boolean)}
                        disabled={createRoomMutation.isPending}
                      />
                      <label htmlFor="facilitator" className="text-sm text-gray-600 cursor-pointer">
                        С фасилитатором
                      </label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="observer"
                        checked={!isFacilitator}
                        onCheckedChange={(checked) => setIsFacilitator(!(checked as boolean))}
                        disabled={createRoomMutation.isPending}
                      />
                      <label htmlFor="observer" className="text-sm text-gray-600 cursor-pointer">
                        Без фасилитатора
                      </label>
                    </div>
                  </div>
                  <Button
                    type="submit"
                    className="w-full bg-[hsl(45,93%,58%)] hover:bg-[hsl(45,93%,48%)] text-white"
                    disabled={createRoomMutation.isPending}
                  >
                    {createRoomMutation.isPending ? "Создание..." : "Создать комнату"}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Join Room */}
            <Card className="card-shadow">
              <CardContent className="p-8">
                <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
                  ПРИСОЕДИНИТЬСЯ К КОМНАТЕ
                </h2>
                <form onSubmit={handleJoinRoom} className="space-y-4">
                  <Input
                    placeholder="ID комнаты"
                    value={joinRoomId}
                    onChange={(e) => setJoinRoomId(e.target.value)}
                    className="border-2 border-purple-200 focus:border-purple-primary uppercase"
                    disabled={joinRoomMutation.isPending}
                  />
                  <Input
                    placeholder="Ваше имя"
                    value={participantName}
                    onChange={(e) => setParticipantName(e.target.value)}
                    className="border-2 border-purple-200 focus:border-purple-primary"
                    disabled={joinRoomMutation.isPending}
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    className="w-full border-2 border-purple-primary text-purple-primary hover:bg-purple-50"
                    disabled={joinRoomMutation.isPending}
                  >
                    {joinRoomMutation.isPending ? "Присоединение..." : "Присоединиться к комнате"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
