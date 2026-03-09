# Backend Dockerfile for Node.js/Express
FROM node:24-alpine

WORKDIR /app/backend

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy application code
COPY . .

# Expose port
EXPOSE 5000

# Start the application
CMD ["npm", "start"]
