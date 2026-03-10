# Docker Deployment Guide for UCQAT PPW

## Prerequisites

- Docker installed on your VPS
- Docker Compose installed
- Git installed (to clone your repository)

## Installation Steps

### 1. Clone Repository on VPS

```bash
git clone <your-repo-url> /home/username/ppmanagement
cd /home/username/ppmanagement
```

### 2. Setup Environment Variables

```bash
# Create backend .env file
cp backend/.env.example backend/.env

# Edit the .env file with your production values
nano backend/.env
```

**Critical variables to update in `.env`:**

- `JWT_SECRET` - Change to a strong random string
- `EMAIL_USER` - Your Gmail address
- `EMAIL_PASSWORD` - Gmail app password (not regular password)
- `MONGODB_URI` - Keep as `mongodb://mongodb:27017/ppmanagement` for Docker

### 3. Build and Start Containers

```bash
# Build Docker images
docker-compose build

# Start all services (backend, frontend, MongoDB)
docker-compose up -d

# View logs
docker-compose logs -f
```

### 4. Seed Initial Data (First Time Only)

```bash
# Run the seed script to create admin/worker accounts
docker-compose exec backend npm run seed
```

### 5. Verify Services Running

```bash
docker-compose ps

# Should show 3 running containers:
# - ppmanagement_mongodb
# - ppmanagement_backend
# - ppmanagement_frontend
```

## Access Your Application

- **Frontend**: http://your-vps-ip:3000
- **Backend API**: http://your-vps-ip:5000
- **MongoDB**: localhost:27017 (internal only)

## Default Credentials

After seeding, login with:

- **Email**: admin@ucqatppw.com
- **Password**: Admin@123456

## Common Docker Commands

```bash
# View logs
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f mongodb

# Restart services
docker-compose restart

# Stop all services
docker-compose down

# Stop and remove all data (WARNING: deletes database)
docker-compose down -v

# Rebuild after code changes
docker-compose build --no-cache
docker-compose up -d
```

## Production Configuration

### 1. Use Reverse Proxy (Nginx/Apache)

Point your domain to the Docker containers:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /api {
        proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### 2. Setup SSL (Let's Encrypt)

```bash
# Install Certbot
sudo apt-get install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot certonly --nginx -d your-domain.com

# Update docker-compose environment variables to use HTTPS
```

### 3. Configure Email (Gmail)

1. Enable 2-Factor Authentication on Gmail
2. Generate App Password: https://myaccount.google.com/apppasswords
3. Use the generated password in `.env` as `EMAIL_PASSWORD`

## Backup Strategy

### Backup MongoDB Data

```bash
# Backup database
docker-compose exec mongodb mongodump --out /data/db/backup

# Copy to local machine
docker cp ppmanagement_db:/data/db/backup ./backup
```

### Backup Uploaded Files

```bash
# Copy uploads directory
docker cp ppmanagement_backend:/app/backend/uploads ./uploads_backup
```

## Troubleshooting

### Containers keep restarting

```bash
docker-compose logs backend
docker-compose logs frontend
# Check for errors and fix the issue
```

### MongoDB connection error

```bash
# Verify MongoDB is healthy
docker-compose ps
# Wait 30 seconds for MongoDB to fully start
# Check MongoDB logs: docker-compose logs mongodb
```

### Port already in use

```bash
# Change ports in docker-compose.yml
# Example: change "5000:5000" to "5001:5000"
nano docker-compose.yml
docker-compose up -d
```

### Email not sending

```bash
# Verify credentials in .env
# Check backend logs for email errors
docker-compose logs backend | grep -i email
```

## Security Checklist

- [ ] Change `JWT_SECRET` to a strong random value
- [ ] Update MongoDB with strong password (optional but recommended for production)
- [ ] Setup SSL/HTTPS with Let's Encrypt
- [ ] Configure firewall to allow only HTTP/HTTPS
- [ ] Use strong email password (Gmail App Password)
- [ ] Enable API key authentication for sensitive endpoints
- [ ] Set `NODE_ENV=production` in backend `.env`
- [ ] Regularly backup MongoDB data
- [ ] Monitor disk space for uploads directory
- [ ] Setup automatic certificate renewal with Certbot

## Scaling Tips

### Add more backend instances (Load Balancing)

```bash
# Duplicate backend service in docker-compose.yml
# Update port mappings (5001, 5002, etc.)
# Use Nginx to load balance between instances
```

### Database Optimization

```bash
# Create indexes in MongoDB
docker-compose exec mongodb mongosh
# db.workorders.createIndex({ "clientName": 1 })
# db.users.createIndex({ "email": 1 })
```

## Support

For issues, check:

1. Docker logs: `docker-compose logs`
2. Environment variables: `cat backend/.env`
3. GitHub repository issues
4. Documentation in README files
