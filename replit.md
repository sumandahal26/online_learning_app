# EduLearn - Online Learning Platform

## Overview

EduLearn is a comprehensive online learning platform built with React and Express.js that provides an interactive educational experience. The platform features course browsing, video lessons, quizzes, progress tracking, and certificate generation. Users can enroll in courses, track their learning progress, and earn certificates upon completion.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript using Vite as the build tool
- **UI Components**: Shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS custom properties for theming
- **State Management**: TanStack Query for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation resolvers

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Authentication**: Replit Auth integration using OpenID Connect with Passport.js
- **Session Management**: Express sessions with PostgreSQL storage using connect-pg-simple
- **API Design**: RESTful API structure with proper error handling middleware

### Database Architecture
- **Database**: PostgreSQL with Neon serverless connection
- **ORM**: Drizzle ORM for type-safe database operations
- **Schema**: Comprehensive relational schema including:
  - Users and authentication sessions
  - Courses, lessons, and quizzes with hierarchical relationships
  - Enrollment tracking and progress monitoring
  - Certificate generation and storage
- **Migrations**: Drizzle Kit for schema migrations and database management

### Key Features
- **Course Management**: Browse courses by category, level, and search functionality
- **Learning Experience**: Video lessons with progress tracking and quiz assessments
- **Progress Tracking**: Detailed analytics on course completion and learning streaks
- **Certificate System**: PDF certificate generation for completed courses
- **Dashboard**: Personalized learning dashboard with statistics and current courses

### Development Environment
- **Development Server**: Vite dev server with hot module replacement
- **Build Process**: Separate client and server builds using Vite and esbuild
- **File Structure**: Monorepo structure with shared types and schemas
- **Path Aliases**: Configured TypeScript path mapping for clean imports

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: Serverless PostgreSQL database connection
- **drizzle-orm**: Type-safe ORM for database operations
- **drizzle-kit**: Database schema management and migrations

### Authentication
- **openid-client**: OpenID Connect client for Replit Auth integration
- **passport**: Authentication middleware for Express.js
- **connect-pg-simple**: PostgreSQL session store for Express sessions

### UI and Styling
- **@radix-ui/react-***: Headless UI components for accessibility
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Utility for managing component variants
- **lucide-react**: Icon library for consistent iconography

### Development Tools
- **vite**: Fast build tool and development server
- **typescript**: Type safety and development tooling
- **@tanstack/react-query**: Server state management and caching
- **react-hook-form**: Form handling and validation
- **zod**: Schema validation library

### Utilities
- **date-fns**: Date manipulation and formatting
- **clsx**: Conditional className utility
- **pdfkit**: PDF generation for certificates
- **memoizee**: Function memoization for performance optimization