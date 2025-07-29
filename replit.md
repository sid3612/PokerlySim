# Pokerly - Planning Poker Web Application

## Overview

Pokerly is a web-based Planning Poker application for Scrum teams. It allows team members to create rooms, join voting sessions, and collaboratively estimate tasks using Fibonacci sequences or other predefined voting presets. The application features real-time collaboration through WebSocket connections and provides statistical analysis of voting results.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

The application follows a full-stack architecture with a clear separation between client and server concerns:

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS with shadcn/ui components
- **State Management**: TanStack Query for server state, local React state for UI state
- **Routing**: Wouter for lightweight client-side routing
- **Real-time Communication**: WebSocket integration for live updates

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ES modules
- **Database**: PostgreSQL with Drizzle ORM
- **Real-time**: WebSocket server for live room updates
- **Storage**: In-memory storage with interface for future database integration

## Key Components

### Database Schema (PostgreSQL + Drizzle)
- **Rooms**: Store room information, voting presets, and current state
- **Participants**: Track users in rooms with facilitator roles and online status
- **Votes**: Record individual votes per round with participant association

### Core Features
1. **Room Management**: Create/join rooms with unique IDs
2. **Participant Management**: Handle facilitator roles and participant tracking
3. **Voting System**: Support for Fibonacci, linear, and T-shirt size presets
4. **Real-time Updates**: Live synchronization of room state and voting progress
5. **Results Calculation**: Statistical analysis (median and average) of votes

### UI Components
- **Landing Page**: Room creation and joining interface
- **Room Page**: Main voting interface with card selection
- **Voting Cards**: Interactive card grid for vote selection
- **Participants Display**: Live participant status and voting indicators
- **Results Modal**: Statistical results presentation

## Data Flow

1. **Room Creation**: User creates room → Server generates unique ID → Database stores room data
2. **Joining**: User joins with room ID → WebSocket connection established → Real-time updates begin
3. **Voting**: User selects card → Vote sent via WebSocket → Server broadcasts updates to all participants
4. **Results**: All votes collected → Server calculates statistics → Results displayed to all participants

## External Dependencies

### Core Dependencies
- **Database**: Neon PostgreSQL (serverless PostgreSQL)
- **ORM**: Drizzle ORM with Drizzle Kit for migrations
- **UI Framework**: Radix UI primitives with shadcn/ui styling
- **WebSocket**: Native WebSocket implementation
- **Form Handling**: React Hook Form with Zod validation

### Development Tools
- **Build Tool**: Vite for frontend bundling
- **Runtime**: tsx for TypeScript execution
- **Bundler**: esbuild for server bundling
- **Styling**: PostCSS with Tailwind CSS

## Deployment Strategy

### Build Process
- Frontend: Vite builds React app to `dist/public`
- Backend: esbuild bundles server code to `dist/index.js`
- Database: Drizzle Kit handles schema migrations

### Environment Configuration
- **Development**: Local development with hot reload via Vite
- **Production**: Bundled application with static file serving
- **Database**: PostgreSQL connection via `DATABASE_URL` environment variable

### File Structure
```
├── client/          # React frontend
├── server/          # Express backend
├── shared/          # Shared types and schemas
├── migrations/      # Database migrations
└── dist/           # Built application
```

The application is designed to be deployed on platforms like Replit with built-in PostgreSQL support, requiring minimal configuration beyond setting the database connection string.