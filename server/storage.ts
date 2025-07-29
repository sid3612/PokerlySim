import { type Room, type InsertRoom, type Participant, type InsertParticipant, type Vote, type InsertVote } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Room operations
  createRoom(room: InsertRoom): Promise<Room>;
  getRoom(id: string): Promise<Room | undefined>;
  updateRoom(id: string, updates: Partial<Room>): Promise<Room | undefined>;

  // Participant operations
  createParticipant(participant: InsertParticipant): Promise<Participant>;
  getParticipantsByRoom(roomId: string): Promise<Participant[]>;
  getParticipant(id: string): Promise<Participant | undefined>;
  updateParticipant(id: string, updates: Partial<Participant>): Promise<Participant | undefined>;
  removeParticipant(id: string): Promise<void>;

  // Vote operations
  createVote(vote: InsertVote): Promise<Vote>;
  getVotesByRoomAndRound(roomId: string, round: number): Promise<Vote[]>;
  removeVotesByRoomAndRound(roomId: string, round: number): Promise<void>;
}

export class MemStorage implements IStorage {
  private rooms: Map<string, Room>;
  private participants: Map<string, Participant>;
  private votes: Map<string, Vote>;

  constructor() {
    this.rooms = new Map();
    this.participants = new Map();
    this.votes = new Map();
  }

  async createRoom(insertRoom: InsertRoom): Promise<Room> {
    const room: Room = {
      ...insertRoom,
      createdAt: new Date(),
    };
    this.rooms.set(room.id, room);
    return room;
  }

  async getRoom(id: string): Promise<Room | undefined> {
    return this.rooms.get(id);
  }

  async updateRoom(id: string, updates: Partial<Room>): Promise<Room | undefined> {
    const room = this.rooms.get(id);
    if (!room) return undefined;
    
    const updatedRoom = { ...room, ...updates };
    this.rooms.set(id, updatedRoom);
    return updatedRoom;
  }

  async createParticipant(insertParticipant: InsertParticipant): Promise<Participant> {
    const id = randomUUID();
    const participant: Participant = {
      ...insertParticipant,
      id,
      joinedAt: new Date(),
    };
    this.participants.set(id, participant);
    return participant;
  }

  async getParticipantsByRoom(roomId: string): Promise<Participant[]> {
    return Array.from(this.participants.values()).filter(
      (participant) => participant.roomId === roomId
    );
  }

  async getParticipant(id: string): Promise<Participant | undefined> {
    return this.participants.get(id);
  }

  async updateParticipant(id: string, updates: Partial<Participant>): Promise<Participant | undefined> {
    const participant = this.participants.get(id);
    if (!participant) return undefined;
    
    const updatedParticipant = { ...participant, ...updates };
    this.participants.set(id, updatedParticipant);
    return updatedParticipant;
  }

  async removeParticipant(id: string): Promise<void> {
    this.participants.delete(id);
  }

  async createVote(insertVote: InsertVote): Promise<Vote> {
    const id = randomUUID();
    const vote: Vote = {
      ...insertVote,
      id,
      createdAt: new Date(),
    };
    this.votes.set(id, vote);
    return vote;
  }

  async getVotesByRoomAndRound(roomId: string, round: number): Promise<Vote[]> {
    return Array.from(this.votes.values()).filter(
      (vote) => vote.roomId === roomId && vote.round === round
    );
  }

  async removeVotesByRoomAndRound(roomId: string, round: number): Promise<void> {
    const votesToRemove = Array.from(this.votes.entries()).filter(
      ([_, vote]) => vote.roomId === roomId && vote.round === round
    );
    
    for (const [id] of votesToRemove) {
      this.votes.delete(id);
    }
  }
}

export const storage = new MemStorage();
