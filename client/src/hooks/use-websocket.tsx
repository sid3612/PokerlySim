import { useEffect, useRef, useState, useCallback } from "react";
import type { WSMessage, RoomState } from "@shared/schema";

export function useWebSocket(roomId: string, participantId?: string) {
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();

  const connect = useCallback(() => {
    if (!roomId || !participantId) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setIsConnected(true);
      // Join the room
      ws.send(JSON.stringify({
        type: "join_room",
        roomId,
        participantId,
      }));
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        
        if (message.type === "room_state") {
          setRoomState(message.data);
        } else if (message.type === "error") {
          console.error("WebSocket error:", message.message);
        }
      } catch (error) {
        console.error("Failed to parse WebSocket message:", error);
      }
    };

    ws.onclose = () => {
      setIsConnected(false);
      // Attempt to reconnect after 3 seconds
      reconnectTimeoutRef.current = setTimeout(() => {
        connect();
      }, 3000);
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
      setIsConnected(false);
    };
  }, [roomId, participantId]);

  const sendMessage = useCallback((message: WSMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    }
  }, []);

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      
      if (wsRef.current) {
        // Send leave room message before closing
        if (wsRef.current.readyState === WebSocket.OPEN && roomId && participantId) {
          wsRef.current.send(JSON.stringify({
            type: "leave_room",
            roomId,
            participantId,
          }));
        }
        wsRef.current.close();
      }
    };
  }, [connect, roomId, participantId]);

  return {
    roomState,
    sendMessage,
    isConnected,
  };
}
