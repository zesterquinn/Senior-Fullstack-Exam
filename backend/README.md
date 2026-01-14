# Backend Server

Express server with MongoDB connection for the Assistant System.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Copy environment file:
```bash
cp .env.example .env
```

3. Update `.env` with your configuration (if needed)

## Development

Run the development server with hot reload:
```bash
npm run dev
```

## Production

Build and start:
```bash
npm run build
npm start
```

## Docker

The backend is configured to run in Docker via `docker-compose.yml`. It will automatically connect to the MongoDB container.

## Environment Variables

- `PORT` - Server port (default: 5000)
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - Secret key for JWT tokens
- `OPENAI_API_KEY` - OpenAI API key for AI features

