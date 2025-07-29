import { useEffect, useRef, useState, useCallback } from "react";
import type { WSMessage, RoomState } from "@shared/schema";

export function useWebSocket(roomId: string, participantId?: string) {
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();

  const connect = useCallback(() => {
    if (!roomId || !participantId) {
      console.log("WebSocket connect skipped: missing roomId or participantId", { roomId, participantId });
      return;
    }

    console.log("Attempting WebSocket connection", { roomId, participantId });
    
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    console.log("WebSocket URL:", wsUrl);
    
    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log("WebSocket connected successfully");
        setIsConnected(true);
        // Join the room
        const joinMessage = {
          type: "join_room",
          roomId,
          participantId,
        };
        console.log("Sending join_room message:", joinMessage);
        ws.send(JSON.stringify(joinMessage));
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          console.log("WebSocket message received:", message);
          
          if (message.type === "room_state") {
            setRoomState(message.data);
          } else if (message.type === "error") {
            console.error("WebSocket server error:", message.message);
          }
        } catch (error) {
          console.error("Failed to parse WebSocket message:", error);
        }
      };

      ws.onclose = (event) => {
        console.log("WebSocket connection closed", { code: event.code, reason: event.reason });
        setIsConnected(false);
        // Only reconnect if it wasn't a clean close
        if (event.code !== 1000) {
          reconnectTimeoutRef.current = setTimeout(() => {
            console.log("Attempting WebSocket reconnection...");
            connect();
          }, 3000);
        }
      };

      ws.onerror = (error) => {
        console.error("WebSocket connection error:", error);
        setIsConnected(false);
      };
    } catch (error) {
      console.error("Failed to create WebSocket:", error);
      setIsConnected(false);
    }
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
