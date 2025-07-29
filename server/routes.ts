import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertRoomSchema, insertParticipantSchema, wsMessageSchema, type RoomState } from "@shared/schema";
import { randomUUID } from "crypto";

interface ExtendedWebSocket extends WebSocket {
  roomId?: string;
  participantId?: string;
}

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // WebSocket server for real-time communication
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  // Store WebSocket connections by room
  const roomConnections = new Map<string, Set<ExtendedWebSocket>>();

  // Helper function to broadcast to room
  function broadcastToRoom(roomId: string, message: any) {
    const connections = roomConnections.get(roomId);
    if (connections) {
      const messageStr = JSON.stringify(message);
      console.log(`Broadcasting to room ${roomId}: ${connections.size} connections`);
      connections.forEach((ws) => {
        if (ws.readyState === WebSocket.OPEN) {
          try {
            ws.send(messageStr);
          } catch (error) {
            console.error('Error sending WebSocket message:', error);
          }
        } else {
          console.log('Removing closed connection from room', roomId);
          connections.delete(ws);
        }
      });
    } else {
      console.log(`No connections found for room ${roomId}`);
    }
  }

  // Helper function to calculate voting results
  function calculateResults(votes: any[]) {
    const numericVotes = votes
      .map(v => v.value)
      .filter(v => v !== '?' && !isNaN(Number(v)))
      .map(Number);

    if (numericVotes.length === 0) {
      return { median: 0, average: 0 };
    }

    const sorted = numericVotes.sort((a, b) => a - b);
    const median = sorted.length % 2 === 0
      ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
      : sorted[Math.floor(sorted.length / 2)];

    const average = numericVotes.reduce((sum, val) => sum + val, 0) / numericVotes.length;

    return { median, average: Math.round(average * 10) / 10 };
  }

  // Helper function to get room state
  async function getRoomState(roomId: string): Promise<RoomState | null> {
    const room = await storage.getRoom(roomId);
    if (!room) return null;

    const participants = await storage.getParticipantsByRoom(roomId);
    const votes = await storage.getVotesByRoomAndRound(roomId, room.currentRound);

    let results;
    if (!room.votingInProgress && votes.length > 0) {
      const { median, average } = calculateResults(votes);
      const participantVotes = await Promise.all(
        votes.map(async (vote) => {
          const participant = await storage.getParticipant(vote.participantId);
          return {
            participantName: participant?.name || 'Unknown',
            value: vote.value,
          };
        })
      );
      results = { median, average, participantVotes };
    }

    return { room, participants, votes, results };
  }

  // WebSocket connection handler
  wss.on('connection', (ws: ExtendedWebSocket) => {
    console.log('New WebSocket connection established');
    
    ws.on('message', async (data) => {
      try {
        const message = wsMessageSchema.parse(JSON.parse(data.toString()));
        console.log('WebSocket message received:', message);

        switch (message.type) {
          case 'join_room':
            console.log(`User ${message.participantId} joining room ${message.roomId}`);
            ws.roomId = message.roomId;
            ws.participantId = message.participantId;
            
            if (!roomConnections.has(message.roomId)) {
              roomConnections.set(message.roomId, new Set());
            }
            roomConnections.get(message.roomId)!.add(ws);
            console.log(`Room ${message.roomId} now has ${roomConnections.get(message.roomId)!.size} connections`);

            // Update participant online status
            await storage.updateParticipant(message.participantId, { isOnline: true });

            // Broadcast updated room state
            const roomState = await getRoomState(message.roomId);
            if (roomState) {
              console.log(`Broadcasting room state to ${roomConnections.get(message.roomId)!.size} connections`);
              broadcastToRoom(message.roomId, { type: 'room_state', data: roomState });
            }
            break;

          case 'leave_room':
            if (ws.roomId) {
              const connections = roomConnections.get(ws.roomId);
              if (connections) {
                connections.delete(ws);
              }
            }

            // Update participant online status
            await storage.updateParticipant(message.participantId, { isOnline: false });

            // Broadcast updated room state
            const updatedRoomState = await getRoomState(message.roomId);
            if (updatedRoomState) {
              broadcastToRoom(message.roomId, { type: 'room_state', data: updatedRoomState });
            }
            break;

          case 'cast_vote':
            const room = await storage.getRoom(message.roomId);
            if (room && room.votingInProgress) {
              // Remove existing vote for this participant in current round
              const existingVotes = await storage.getVotesByRoomAndRound(message.roomId, room.currentRound);
              const existingVote = existingVotes.find(v => v.participantId === message.participantId);
              if (existingVote) {
                await storage.removeVotesByRoomAndRound(message.roomId, room.currentRound);
                // Recreate all votes except the one being replaced
                for (const vote of existingVotes) {
                  if (vote.participantId !== message.participantId) {
                    await storage.createVote({
                      roomId: vote.roomId,
                      participantId: vote.participantId,
                      round: vote.round,
                      value: vote.value,
                    });
                  }
                }
              }

              // Create new vote
              await storage.createVote({
                roomId: message.roomId,
                participantId: message.participantId,
                round: room.currentRound,
                value: message.value,
              });

              // Check if all participants have voted
              const participants = await storage.getParticipantsByRoom(message.roomId);
              const onlineParticipants = participants.filter(p => p.isOnline);
              const votes = await storage.getVotesByRoomAndRound(message.roomId, room.currentRound);

              // Don't automatically stop voting when all participants have voted
              // Wait for facilitator to show results

              // Broadcast updated room state
              const votingRoomState = await getRoomState(message.roomId);
              if (votingRoomState) {
                broadcastToRoom(message.roomId, { type: 'room_state', data: votingRoomState });
              }
            }
            break;

          case 'show_results':
            console.log('Show results request for room:', message.roomId);
            await storage.updateRoom(message.roomId, { votingInProgress: false });
            
            const resultsRoomState = await getRoomState(message.roomId);
            console.log('Results room state:', resultsRoomState);
            if (resultsRoomState) {
              broadcastToRoom(message.roomId, { type: 'room_state', data: resultsRoomState });
            }
            break;

          case 'start_new_round':
            const currentRoom = await storage.getRoom(message.roomId);
            if (currentRoom) {
              const newRound = currentRoom.currentRound + 1;
              await storage.updateRoom(message.roomId, { 
                currentRound: newRound, 
                votingInProgress: true 
              });
              
              // Clear votes from previous round (they're already calculated)
              await storage.removeVotesByRoomAndRound(message.roomId, currentRoom.currentRound);

              const newRoundState = await getRoomState(message.roomId);
              if (newRoundState) {
                broadcastToRoom(message.roomId, { type: 'room_state', data: newRoundState });
              }
            }
            break;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
        ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
      }
    });

    ws.on('close', async () => {
      if (ws.roomId) {
        const connections = roomConnections.get(ws.roomId);
        if (connections) {
          connections.delete(ws);
        }

        if (ws.participantId) {
          await storage.updateParticipant(ws.participantId, { isOnline: false });
          
          const roomState = await getRoomState(ws.roomId);
          if (roomState) {
            broadcastToRoom(ws.roomId, { type: 'room_state', data: roomState });
          }
        }
      }
    });
  });

  // REST API routes
  app.post('/api/rooms', async (req, res) => {
    try {
      const { name, facilitatorName, votingPreset = 'fibonacci', isFacilitator = true } = req.body;
      
      const roomId = randomUUID().substring(0, 8).toUpperCase();
      
      // Create room
      const room = await storage.createRoom({
        id: roomId,
        name,
        facilitatorId: '',
        votingPreset,
        isActive: true,
        currentRound: 1,
        votingInProgress: true,
      });

      // Create facilitator participant
      const facilitator = await storage.createParticipant({
        roomId: room.id,
        name: facilitatorName,
        isFacilitator,
        isOnline: true,
        avatar: facilitatorName.charAt(0).toUpperCase(),
      });

      // Update room with facilitator ID
      await storage.updateRoom(room.id, { facilitatorId: facilitator.id });

      res.json({ room, facilitator });
    } catch (error) {
      console.error('Create room error:', error);
      res.status(500).json({ message: 'Failed to create room' });
    }
  });

  app.post('/api/rooms/:roomId/join', async (req, res) => {
    try {
      const { roomId } = req.params;
      const { participantName } = req.body;

      const room = await storage.getRoom(roomId);
      if (!room) {
        return res.status(404).json({ message: 'Room not found' });
      }

      const participant = await storage.createParticipant({
        roomId,
        name: participantName,
        isFacilitator: false,
        isOnline: true,
        avatar: participantName.charAt(0).toUpperCase(),
      });

      res.json({ room, participant });
    } catch (error) {
      console.error('Join room error:', error);
      res.status(500).json({ message: 'Failed to join room' });
    }
  });

  app.get('/api/rooms/:roomId', async (req, res) => {
    try {
      const { roomId } = req.params;
      const roomState = await getRoomState(roomId);
      
      if (!roomState) {
        return res.status(404).json({ message: 'Room not found' });
      }

      res.json(roomState);
    } catch (error) {
      console.error('Get room state error:', error);
      res.status(500).json({ message: 'Failed to get room state' });
    }
  });

  return httpServer;
}
