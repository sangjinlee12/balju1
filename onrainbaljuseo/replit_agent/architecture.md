# Architecture Overview

## Overview

This repository contains a full-stack web application for managing electrical materials orders. The system allows users to create, track, and manage orders for electrical materials, generate PDF invoices, send emails to suppliers, and maintain catalogs of materials and suppliers.

The application follows a modern web architecture with a Node.js Express backend, React frontend, and PostgreSQL database (via Neon DB serverless). It's designed for deployment on the Render platform.

## System Architecture

The system follows a classic client-server architecture with clear separation between frontend and backend:

### Frontend

- **Technology**: React with TypeScript
- **UI Framework**: Custom components built with Radix UI primitives and styled with Tailwind CSS
- **State Management**: React Query for server state management and data fetching
- **Routing**: Uses Wouter for lightweight client-side routing
- **Build Tool**: Vite for fast development and optimized production builds

### Backend

- **Technology**: Node.js with Express framework
- **API Style**: RESTful API endpoints
- **Runtime**: ESM modules (uses `type: module` in package.json)
- **Language**: TypeScript compiled with esbuild for production
- **Development Mode**: Uses tsx for TypeScript execution during development

### Database

- **Primary Database**: PostgreSQL (via Neon Database serverless)
- **ORM**: Drizzle ORM for type-safe database operations
- **Schema Management**: Drizzle Kit for migrations
- **Fallback Storage**: File-based JSON storage (in data/ directory) for development or when database is unavailable

### File Storage

- Static file storage is used for various purposes:
  - **Uploads Directory**: For storing uploaded files (e.g., company stamps)
  - **PDF Directory**: For storing generated PDF order forms
  - **Data Directory**: For storing JSON data when using file-based storage

## Key Components

### Server-side Components

1. **Express Server** (`server/index.ts`)
   - Main entry point for the application
   - Sets up middleware, routes, and serves the frontend application
   - Handles API requests and static file serving

2. **Database Connection** (`server/db.ts`)
   - Configures connection to Neon PostgreSQL database
   - Sets up Drizzle ORM with the schema

3. **Storage Interface** (`server/storage.ts`)
   - Defines a storage abstraction that can be implemented by different storage backends
   - Allows for database or file-based storage implementations

4. **API Routes** (`server/routes.ts`)
   - Defines RESTful API endpoints for:
     - Companies management
     - Suppliers management
     - Orders management
     - Material categories
     - Email settings
     - PDF generation
     - File uploads

5. **PDF Generation** (inferred from code snippets)
   - Uses PDFKit for generating order PDF documents
   - Includes company stamps and formatted order details

6. **Email Service**
   - Uses Nodemailer or SendGrid for sending emails to suppliers
   - Configurable email settings for different SMTP providers

### Client-side Components

1. **React App** (`client/src/App.tsx`)
   - Main React application entry point
   - Sets up routing, theme provider, and global layout

2. **Page Components** (`client/src/pages/*.tsx`)
   - Dashboard - Overview of system activity
   - Order Form - For creating new orders
   - Order History - For viewing past orders
   - Material Categories - For managing material catalog
   - Settings - For configuring system settings

3. **UI Components** (`client/src/components/ui/*.tsx`)
   - Comprehensive set of UI components based on Radix UI primitives
   - Styled with Tailwind CSS using a consistent design system
   - Includes form controls, dialogs, data display components, etc.

4. **Feature Components** (`client/src/components/*/*.tsx`)
   - Specialized components for specific features (order forms, material management, etc.)
   - Composed of UI components to build more complex interfaces

5. **API Client** (`client/src/lib/queryClient.ts`)
   - Handles API requests to the backend
   - Integrates with React Query for data fetching, caching, and state management

### Database Schema

The database schema (defined in `shared/schema.ts`) includes several key entities:

1. **Users**
   - Authentication and user management

2. **Companies**
   - Stores company information for order forms
   - Includes name, address, contact details, and stamp image

3. **Suppliers**
   - Stores supplier information for sending orders
   - Includes contact details and communication preferences

4. **Email Settings**
   - Configures email delivery settings (SMTP server, credentials)

5. **Material Categories**
   - Catalog of available materials with specifications and units

6. **Orders**
   - Stores order details, including materials, quantities, and prices
   - Links to companies and suppliers
   - Tracks order status and generated PDFs

7. **Staff Members**
   - Stores information about staff members who can place orders

## Data Flow

1. **Order Creation Process**
   - User selects materials and quantities from the catalog
   - User enters order details (site, manager, etc.)
   - System calculates total amount
   - Order is saved to the database
   - System generates PDF order form if requested
   - Order can be emailed to supplier if needed

2. **Data Persistence**
   - Primary flow: Data is saved to PostgreSQL via Drizzle ORM
   - Alternative flow: Data can be saved to JSON files in the data/ directory
   - The system appears to have a fallback mechanism to use file-based storage if database is unavailable

3. **PDF Generation**
   - Order data is fetched from storage
   - PDF is generated using PDFKit
   - PDF is saved to the pdf/ directory
   - URL to the PDF is stored with the order

4. **Email Delivery**
   - System uses configured email settings to connect to SMTP server
   - Email is composed with order details and optional PDF attachment
   - Email is sent to the supplier

## External Dependencies

### Frontend Dependencies

- **UI Framework**: Radix UI components (accordions, dialogs, etc.)
- **Styling**: Tailwind CSS for utility-based styling
- **Data Fetching**: React Query for server state management
- **Routing**: Wouter for client-side routing
- **Forms**: React Hook Form with Zod for validation
- **Icons**: Lucide React for iconography

### Backend Dependencies

- **Web Framework**: Express.js for HTTP server
- **Database ORM**: Drizzle ORM with Neon Database (PostgreSQL)
- **PDF Generation**: PDFKit
- **Email**: Nodemailer and/or SendGrid
- **File Parsing**: PDF-parse, xlsx for file processing
- **File Upload**: Multer for handling multipart/form-data

## Deployment Strategy

The application is configured for deployment on the Render platform:

1. **Configuration Files**
   - `render.yaml`: Defines the Render service configuration
   - `.env` and `.env.example`: Environment variable templates
   - `Procfile`: Alternative deployment command for other platforms

2. **Database**
   - Uses Neon Database (serverless PostgreSQL)
   - Connection string provided via environment variables

3. **Build Process**
   - Frontend is built with Vite
   - Backend is bundled with esbuild
   - Output is placed in the dist/ directory

4. **File Storage**
   - Uses Render's disk feature for persistent file storage
   - Configured in render.yaml with mountPath: /var/data

5. **Environment Configuration**
   - Production settings in .env
   - Database URL provided by Render's environment integration
   - CORS, port settings, and file paths configurable via environment variables

6. **Scaling**
   - Configured as a standard web service in Render
   - Uses free tier by default (can be adjusted for production needs)

## Development Workflow

1. **Local Development**
   - Uses Vite dev server with HMR for frontend
   - Backend uses tsx for TypeScript execution without compilation
   - Environment variables from .env file
   - Supports Replit development environment

2. **Database Management**
   - Drizzle Kit for migrations and schema management
   - `npm run db:push` command to update database schema

3. **Build and Deploy**
   - `npm run build` creates production build
   - `npm start` runs the production server
   - Automated deployment via Render's Git integration

## Security Considerations

- Passwords stored in the database (implementation details not fully visible)
- File uploads restricted by type and size
- CORS configured via environment variables
- No visible JWT or session-based authentication in the provided code snippets
- Email credentials stored in database or environment variables