# 전기자재 발주관리 시스템

## Overview

This is a full-stack web application for managing electrical materials orders, built specifically for electrical construction companies. The system allows users to create, track, and manage orders for electrical materials, generate PDF invoices, and send them via email to suppliers.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized production builds
- **UI Components**: Custom components built with Radix UI primitives
- **Styling**: Tailwind CSS with custom design system
- **State Management**: React Query (TanStack Query) for server state
- **Routing**: Wouter for lightweight client-side routing
- **Forms**: React Hook Form with Zod validation
- **Internationalization**: Korean language support with Noto Sans KR fonts

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ESM modules
- **API Design**: RESTful API endpoints
- **Development**: tsx for TypeScript execution during development
- **Production Build**: esbuild for optimized bundling

### Database Architecture
- **Primary Database**: PostgreSQL via Neon Database (serverless)
- **ORM**: Drizzle ORM for type-safe database operations
- **Schema Management**: Drizzle Kit for migrations and schema management
- **Fallback Storage**: File-based JSON storage for development/offline scenarios

## Key Components

### Core Features
1. **Order Management**: Create, edit, view, and track electrical material orders
2. **PDF Generation**: Automatic PDF invoice generation with Korean font support
3. **Email Integration**: Send orders directly to suppliers via email
4. **Material Categories**: Comprehensive catalog of electrical materials with specifications
5. **Supplier Management**: Maintain supplier contact information and preferences
6. **Company Settings**: Multi-company support with configurable company information
7. **Staff Management**: Track order managers and their contact information

### Data Models
- **Orders**: Order details, materials, pricing, and delivery information
- **Companies**: Client company information with digital stamps
- **Suppliers**: Supplier contact details and preferences
- **Material Categories**: Standardized electrical material specifications
- **Staff Members**: Order managers and their responsibilities
- **Email Settings**: SMTP configuration for automated email sending

### File Management
- **Uploads**: Company stamp images and document attachments
- **PDF Storage**: Generated order PDFs with Korean text support
- **Static Assets**: Documentation and sample files

## Data Flow

1. **Order Creation**: Users fill out order forms with material specifications
2. **Data Validation**: Client and server-side validation using Zod schemas
3. **Database Storage**: Orders stored in PostgreSQL with full audit trail
4. **PDF Generation**: Automated PDF creation with company branding
5. **Email Delivery**: Optional email sending to suppliers with PDF attachments
6. **Order Tracking**: Status updates and modification history

## External Dependencies

### Core Libraries
- **@neondatabase/serverless**: PostgreSQL serverless database connection
- **drizzle-orm**: Type-safe database operations
- **@radix-ui/***: Accessible UI component primitives
- **@tanstack/react-query**: Server state management
- **react-hook-form**: Form handling and validation
- **zod**: Runtime type validation
- **@sendgrid/mail**: Email delivery service
- **pdf-parse**: PDF text extraction for material import
- **xlsx**: Excel file processing

### UI and Styling
- **tailwindcss**: Utility-first CSS framework
- **@tailwindcss/vite**: Vite integration for Tailwind
- **lucide-react**: Icon library
- **class-variance-authority**: Component variant management

### Development Tools
- **tsx**: TypeScript execution for development
- **esbuild**: Production bundling
- **@replit/vite-plugin-***: Replit-specific development tools

## Deployment Strategy

### Environment Requirements
- Node.js 18+ runtime
- PostgreSQL database (Neon DB recommended)
- SMTP server access for email functionality
- File system access for uploads and PDF storage

### Build Process
1. **Frontend Build**: Vite builds React application to `dist/public`
2. **Backend Build**: esbuild compiles TypeScript server to `dist/index.js`
3. **Database Migration**: Drizzle Kit manages schema migrations
4. **Static Files**: Uploads and generated PDFs served from file system

### Configuration
- Database connection via `DATABASE_URL` environment variable
- Email settings configurable through admin interface
- Company information and branding customizable per client
- Material categories can be imported from Excel files

## Changelog

```
Changelog:
- June 29, 2025. Initial setup
```

## User Preferences

```
Preferred communication style: Simple, everyday language.
```