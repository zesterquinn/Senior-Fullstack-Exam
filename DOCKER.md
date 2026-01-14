# Docker Setup Guide

This project includes a Docker Compose configuration for running MongoDB locally.

## Prerequisites

- Docker Desktop installed and running
- Docker Compose (usually included with Docker Desktop)

## Quick Start

1. **Start MongoDB and Mongo Express:**
   ```bash
   docker-compose up -d
   ```

2. **Check if services are running:**
   ```bash
   docker-compose ps
   ```

3. **View logs:**
   ```bash
   docker-compose logs -f mongodb
   ```

## Services

### MongoDB
- **Port:** 27017
- **Username:** admin
- **Password:** password123
- **Database:** assistant-system
- **Connection String:** `mongodb://admin:password123@localhost:27017/assistant-system?authSource=admin`

### Mongo Express (Web UI)
- **URL:** http://localhost:8081
- **Username:** admin
- **Password:** admin
- Access the web interface to browse and manage your MongoDB databases

## Stopping Services

```bash
# Stop services
docker-compose stop

# Stop and remove containers
docker-compose down

# Stop and remove containers + volumes (⚠️ deletes all data)
docker-compose down -v
```

## Data Persistence

MongoDB data is persisted in Docker volumes:
- `mongodb_data`: Database files
- `mongodb_config`: Configuration files

Data will persist even if you stop the containers. To completely remove data, use `docker-compose down -v`.

## Connecting from Your Application

Use this connection string in your backend `.env` file:
```
MONGODB_URI=mongodb://admin:password123@localhost:27017/assistant-system?authSource=admin
```

Or if connecting from another Docker container in the same network:
```
MONGODB_URI=mongodb://admin:password123@mongodb:27017/assistant-system?authSource=admin
```

## Security Note

⚠️ **Important:** The default credentials in this setup are for development only. For production:
1. Change the MongoDB root username and password
2. Change the Mongo Express credentials
3. Use environment variables or Docker secrets
4. Restrict network access

