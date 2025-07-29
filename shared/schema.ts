import { sql } from "drizzle-orm";
import { pgTable, text, varchar, jsonb, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const rooms = pgTable("rooms", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  facilitatorId: varchar("facilitator_id").notNull(),
  votingPreset: text("voting_preset").notNull().default("fibonacci"),
  isActive: boolean("is_active").notNull().default(true),
  currentRound: integer("current_round").notNull().default(1),
  votingInProgress: boolean("voting_in_progress").notNull().default(false),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const participants = pgTable("participants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  roomId: varchar("room_id").notNull(),
  name: text("name").notNull(),
  isFacilitator: boolean("is_facilitator").notNull().default(false),
  isOnline: boolean("is_online").notNull().default(true),
  avatar: text("avatar").notNull(),
  joinedAt: timestamp("joined_at").notNull().default(sql`now()`),
});

export const votes = pgTable("votes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  roomId: varchar("room_id").notNull(),
  participantId: varchar("participant_id").notNull(),
  round: integer("round").notNull(),
  value: text("value").notNull(),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const insertRoomSchema = createInsertSchema(rooms).omit({
  createdAt: true,
});

export const insertParticipantSchema = createInsertSchema(participants).omit({
  id: true,
  joinedAt: true,
});

export const insertVoteSchema = createInsertSchema(votes).omit({
  id: true,
  createdAt: true,
});

export type InsertRoom = z.infer<typeof insertRoomSchema>;
export type Room = typeof rooms.$inferSelect;
export type InsertParticipant = z.infer<typeof insertParticipantSchema>;
export type Participant = typeof participants.$inferSelect;
export type InsertVote = z.infer<typeof insertVoteSchema>;
export type Vote = typeof votes.$inferSelect;

// WebSocket message types
export const wsMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("join_room"),
    roomId: z.string(),
    participantId: z.string(),
  }),
  z.object({
    type: z.literal("leave_room"),
    roomId: z.string(),
    participantId: z.string(),
  }),
  z.object({
    type: z.literal("cast_vote"),
    roomId: z.string(),
    participantId: z.string(),
    value: z.string(),
  }),
  z.object({
    type: z.literal("show_results"),
    roomId: z.string(),
  }),
  z.object({
    type: z.literal("start_new_round"),
    roomId: z.string(),
  }),
]);

export type WSMessage = z.infer<typeof wsMessageSchema>;

// Response types
export interface RoomState {
  room: Room;
  participants: Participant[];
  votes: Vote[];
  results?: {
    median: number;
    average: number;
    participantVotes: Array<{
      participantName: string;
      value: string;
    }>;
  };
}
