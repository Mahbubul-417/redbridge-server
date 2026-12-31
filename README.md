# RedBridge – Blood Donation Platform (Backend)

## Project Overview

RedBridge is a blood donation platform that connects blood donors with people who need blood. This backend provides authentication, user management, donation request management, donor searching, funding, and AI-powered chatbot services.

## Live Backend

https://redbridge-server.onrender.com

## Frontend Website

https://redbridge-client.vercel.app/

## GitHub Repository

https://github.com/Mahbubul-417/redbridge-server

## Key Features

- Secure user authentication using Better Auth.
- JWT-based authentication and protected API routes.
- Three user roles: Donor, Volunteer, and Admin.
- User profile management.
- Admin user management, including blocking, unblocking, and role updates.
- Donation request creation, editing, deletion, and status management.
- Donor searching by blood group, district, and upazila.
- Dashboard statistics for administrators.
- Stripe payment integration for funding.
- AI-powered chatbot using Google Gemini.
- MongoDB database integration.
- Role-based access control.

## Technologies and Packages

- Node.js
- Express.js
- TypeScript
- MongoDB
- Better Auth
- @better-auth/mongo-adapter
- jose
- Stripe
- @google/genai
- CORS
- dotenv
- tsx

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Mahbubul-417/redbridge-server.git
```

### 2. Navigate to the Project Directory

```bash
cd redbridge-server
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root directory and add:

```env
PORT=5000
CLIENT_URL=http://localhost:3000
MONGODB_URI=your_mongodb_connection_string
BETTER_AUTH_SECRET=your_better_auth_secret
BETTER_AUTH_URL=http://localhost:5000
STRIPE_SECRET_KEY=your_stripe_secret_key
GEMINI_API_KEY=your_gemini_api_key
```

Replace the placeholder values with your actual credentials. Never commit your secret keys to GitHub.

### 5. Run the Development Server

```bash
npm run dev
```

The backend server will run at:

http://localhost:5000

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the development server with automatic reload |
| `npm run build` | Compiles TypeScript into JavaScript |
| `npm start` | Starts the production server |

## API Routes

| Route | Description |
|---|---|
| `/api/auth/*` | Authentication |
| `/api/users` | User and profile management |
| `/api/donation-requests` | Donation request management |
| `/api/funding` | Funding and payment |
| `/api/chatbot` | AI chatbot |

## Database

MongoDB Atlas is used to store user information, donation requests, and funding records.

## Deployment

- Backend: Render
- Frontend: Vercel
- Database: MongoDB Atlas

## Frontend Repository

https://github.com/Mahbubul-417/redbridge-client

## Author

Md. Mahbubul Haque

GitHub: https://github.com/Mahbubul-417