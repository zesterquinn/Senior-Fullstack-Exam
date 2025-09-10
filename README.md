# 🚀 AI Assistant System

A full-stack application featuring an AI-powered chat interface with user authentication, assistant configuration, and real-time conversations using the OpenAI API.

## 📌 Features

- **User Authentication**
  - JWT-based login & registration
  - Secure password hashing with bcrypt
  - Protected routes and API endpoints

- **Assistant Management**
  - Create and configure AI assistants
  - Customize assistant parameters (name, model, temperature)
  - Support for multiple assistant configurations per user

- **Chat Interface**
  - Real-time chat with OpenAI API integration
  - Persistent conversation history
  - Responsive and intuitive UI

## 🏗️ Tech Stack

- **Frontend:** React.js (with React Router)
- **Backend:** Node.js + Express
- **Database:** MongoDB
- **AI:** OpenAI API

## 🚀 Getting Started

### Prerequisites

- Node.js (v16 or higher)
- MongoDB (local or Atlas)
- OpenAI API Key

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/iceman-vici/Senior-Fullstack-Exam.git
cd Senior-Fullstack-Exam
```

2. **Backend Setup**
```bash
cd backend
npm install
```

Create `.env` file:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/assistant-system
JWT_SECRET=your-secret-key-here
OPENAI_API_KEY=your-openai-api-key
```

Start the server:
```bash
npm run dev
```

3. **Frontend Setup**
```bash
cd frontend
npm install
```

Create `.env` file:
```env
VITE_API_URL=http://localhost:5000/api
```

Start the development server:
```bash
npm run dev
```

4. **Access the application**
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000

## 📋 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile (protected)

### Assistant Management
- `GET /api/assistants` - Get user's assistants (protected)
- `POST /api/assistants` - Create new assistant (protected)
- `PUT /api/assistants/:id` - Update assistant (protected)
- `DELETE /api/assistants/:id` - Delete assistant (protected)

### Chat
- `POST /api/chat` - Send message to assistant (protected)
- `GET /api/chat/history/:assistantId` - Get chat history (protected)

## 📝 License

MIT License
