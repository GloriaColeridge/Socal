# BlockSocial Deployment Guide

## Overview

This guide covers deploying the BlockSocial platform to various environments, from local development to production.

## Prerequisites

- Node.js 18+ and npm
- Docker and Docker Compose
- MongoDB (or MongoDB Atlas)
- Redis
- IPFS node (or Infura IPFS)
- Ethereum wallet with testnet/mainnet ETH
- Domain name and SSL certificate (for production)

## Local Development

### Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/GloriaColeridge/new_project.git
   cd new_project
   ```

2. **Run the deployment script**
   ```bash
   chmod +x scripts/deploy.sh
   ./scripts/deploy.sh
   ```

3. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - API Health: http://localhost:5000/health

### Manual Setup

1. **Install dependencies**
   ```bash
   # Root dependencies
   npm install
   
   # Frontend dependencies
   cd frontend && npm install && cd ..
   
   # Backend dependencies
   cd backend && npm install && cd ..
   
   # Contract dependencies
   cd contracts && npm install && cd ..
   ```

2. **Configure environment**
   ```bash
   cp env.example .env
   # Edit .env with your configuration
   ```

3. **Start services**
   ```bash
   # Start database and cache
   docker-compose up -d mongodb redis
   
   # Deploy smart contracts
   cd contracts
   npx hardhat compile
   npx hardhat run scripts/deploy.js --network localhost
   cd ..
   
   # Start backend
   cd backend
   npm run dev
   
   # Start frontend (in another terminal)
   cd frontend
   npm run dev
   ```

## Production Deployment

### Using Docker Compose

1. **Prepare production environment**
   ```bash
   # Set production environment
   export NODE_ENV=production
   
   # Update .env for production
   cp env.example .env.production
   # Edit .env.production with production values
   ```

2. **Build and deploy**
   ```bash
   # Build all services
   docker-compose -f docker-compose.prod.yml build
   
   # Deploy to production
   docker-compose -f docker-compose.prod.yml up -d
   ```

3. **Verify deployment**
   ```bash
   # Check service status
   docker-compose -f docker-compose.prod.yml ps
   
   # Check logs
   docker-compose -f docker-compose.prod.yml logs -f
   ```

### Using Kubernetes

1. **Create Kubernetes manifests**
   ```bash
   # Generate manifests from Docker Compose
   kompose convert -f docker-compose.yml
   
   # Apply to cluster
   kubectl apply -f .
   ```

2. **Configure ingress**
   ```yaml
   apiVersion: networking.k8s.io/v1
   kind: Ingress
   metadata:
     name: blocksocial-ingress
   spec:
     tls:
     - hosts:
       - api.blocksocial.com
       - app.blocksocial.com
       secretName: blocksocial-tls
     rules:
     - host: api.blocksocial.com
       http:
         paths:
         - path: /
           pathType: Prefix
           backend:
             service:
               name: backend
               port:
                 number: 5000
     - host: app.blocksocial.com
       http:
         paths:
         - path: /
           pathType: Prefix
           backend:
             service:
               name: frontend
               port:
                 number: 3000
   ```

### Using AWS ECS

1. **Create ECS cluster**
   ```bash
   aws ecs create-cluster --cluster-name blocksocial-cluster
   ```

2. **Create task definitions**
   ```bash
   # Register task definitions
   aws ecs register-task-definition --cli-input-json file://backend-task-definition.json
   aws ecs register-task-definition --cli-input-json file://frontend-task-definition.json
   ```

3. **Create services**
   ```bash
   # Create backend service
   aws ecs create-service \
     --cluster blocksocial-cluster \
     --service-name backend-service \
     --task-definition backend:1 \
     --desired-count 2
   
   # Create frontend service
   aws ecs create-service \
     --cluster blocksocial-cluster \
     --service-name frontend-service \
     --task-definition frontend:1 \
     --desired-count 2
   ```

## Smart Contract Deployment

### Testnet Deployment

1. **Configure testnet**
   ```bash
   cd contracts
   
   # Set testnet configuration
   export NETWORK=goerli
   export INFURA_API_KEY=your_infura_key
   export PRIVATE_KEY=your_private_key
   ```

2. **Deploy contracts**
   ```bash
   # Compile contracts
   npx hardhat compile
   
   # Deploy to testnet
   npx hardhat run scripts/deploy.js --network goerli
   
   # Verify contracts
   npx hardhat verify --network goerli <contract_address>
   ```

### Mainnet Deployment

1. **Prepare mainnet deployment**
   ```bash
   # Set mainnet configuration
   export NETWORK=mainnet
   export INFURA_API_KEY=your_infura_key
   export PRIVATE_KEY=your_private_key
   ```

2. **Deploy with verification**
   ```bash
   # Deploy contracts
   npx hardhat run scripts/deploy.js --network mainnet
   
   # Verify all contracts
   npx hardhat verify --network mainnet <social_token_address>
   npx hardhat verify --network mainnet <social_platform_address>
   npx hardhat verify --network mainnet <governance_address>
   ```

3. **Update environment variables**
   ```bash
   # Update .env with deployed addresses
   SOCIAL_TOKEN_ADDRESS=0x...
   SOCIAL_PLATFORM_ADDRESS=0x...
   GOVERNANCE_ADDRESS=0x...
   TIMELOCK_ADDRESS=0x...
   ```

## Database Setup

### MongoDB Atlas

1. **Create cluster**
   - Go to MongoDB Atlas
   - Create a new cluster
   - Configure network access
   - Create database user

2. **Configure connection**
   ```bash
   # Update .env
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/blockchain-social
   ```

### Self-hosted MongoDB

1. **Install MongoDB**
   ```bash
   # Ubuntu/Debian
   sudo apt-get install mongodb
   
   # macOS
   brew install mongodb
   ```

2. **Configure MongoDB**
   ```bash
   # Start MongoDB
   sudo systemctl start mongod
   
   # Create database and user
   mongo
   use blockchain-social
   db.createUser({
     user: "blocksocial",
     pwd: "password",
     roles: ["readWrite"]
   })
   ```

## IPFS Setup

### Using Infura IPFS

1. **Create Infura account**
   - Go to Infura.io
   - Create new project
   - Get project ID and secret

2. **Configure IPFS**
   ```bash
   # Update .env
   IPFS_PROJECT_ID=your_project_id
   IPFS_PROJECT_SECRET=your_project_secret
   ```

### Self-hosted IPFS

1. **Install IPFS**
   ```bash
   # Download IPFS
   wget https://dist.ipfs.io/go-ipfs/v0.17.0/go-ipfs_v0.17.0_linux-amd64.tar.gz
   tar -xzf go-ipfs_v0.17.0_linux-amd64.tar.gz
   cd go-ipfs
   sudo ./install.sh
   ```

2. **Initialize and start IPFS**
   ```bash
   # Initialize IPFS
   ipfs init
   
   # Start IPFS daemon
   ipfs daemon
   ```

## Monitoring and Logging

### Application Monitoring

1. **Set up Sentry**
   ```bash
   # Install Sentry
   npm install @sentry/node @sentry/react
   
   # Configure Sentry
   export SENTRY_DSN=your_sentry_dsn
   ```

2. **Set up Prometheus metrics**
   ```bash
   # Install prometheus client
   npm install prom-client
   
   # Add metrics endpoint
   app.get('/metrics', (req, res) => {
     res.set('Content-Type', register.contentType);
     res.end(register.metrics());
   });
   ```

### Log Management

1. **Configure Winston logging**
   ```javascript
   const winston = require('winston');
   
   const logger = winston.createLogger({
     level: 'info',
     format: winston.format.combine(
       winston.format.timestamp(),
       winston.format.json()
     ),
     transports: [
       new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
       new winston.transports.File({ filename: 'logs/combined.log' })
     ]
   });
   ```

2. **Set up log rotation**
   ```bash
   # Install logrotate
   sudo apt-get install logrotate
   
   # Configure log rotation
   sudo nano /etc/logrotate.d/blocksocial
   ```

## Security Considerations

### SSL/TLS Configuration

1. **Obtain SSL certificate**
   ```bash
   # Using Let's Encrypt
   sudo certbot --nginx -d api.blocksocial.com
   sudo certbot --nginx -d app.blocksocial.com
   ```

2. **Configure Nginx SSL**
   ```nginx
   server {
       listen 443 ssl http2;
       server_name api.blocksocial.com;
       
       ssl_certificate /etc/letsencrypt/live/api.blocksocial.com/fullchain.pem;
       ssl_certificate_key /etc/letsencrypt/live/api.blocksocial.com/privkey.pem;
       
       location / {
           proxy_pass http://backend:5000;
       }
   }
   ```

### Environment Security

1. **Secure environment variables**
   ```bash
   # Use secrets management
   export $(cat .env | xargs)
   
   # Or use AWS Secrets Manager
   aws secretsmanager get-secret-value --secret-id blocksocial/prod
   ```

2. **Database security**
   ```bash
   # Enable authentication
   mongod --auth
   
   # Configure firewall
   sudo ufw allow from 10.0.0.0/8 to any port 27017
   ```

## Backup and Recovery

### Database Backup

1. **MongoDB backup**
   ```bash
   # Create backup
   mongodump --uri="mongodb://username:password@host:port/database" --out=/backup
   
   # Restore backup
   mongorestore --uri="mongodb://username:password@host:port/database" /backup
   ```

2. **Automated backups**
   ```bash
   # Create backup script
   #!/bin/bash
   DATE=$(date +%Y%m%d_%H%M%S)
   mongodump --uri="$MONGODB_URI" --out="/backup/mongodb_$DATE"
   
   # Schedule with cron
   0 2 * * * /path/to/backup_script.sh
   ```

### IPFS Backup

1. **Pin important content**
   ```bash
   # Pin content to multiple nodes
   ipfs pin add QmHash...
   
   # Backup IPFS data
   tar -czf ipfs_backup.tar.gz ~/.ipfs
   ```

## Troubleshooting

### Common Issues

1. **Database connection issues**
   ```bash
   # Check MongoDB status
   sudo systemctl status mongod
   
   # Check connection
   mongo --eval "db.adminCommand('ismaster')"
   ```

2. **IPFS connection issues**
   ```bash
   # Check IPFS status
   ipfs id
   
   # Test connectivity
   ipfs cat QmHash...
   ```

3. **Smart contract issues**
   ```bash
   # Check contract deployment
   npx hardhat verify --network mainnet <address>
   
   # Check contract state
   npx hardhat console --network mainnet
   ```

### Performance Optimization

1. **Database optimization**
   ```javascript
   // Add indexes
   db.posts.createIndex({ "author": 1, "createdAt": -1 })
   db.posts.createIndex({ "hashtags": 1 })
   db.posts.createIndex({ "engagementScore": -1 })
   ```

2. **Caching strategy**
   ```javascript
   // Redis caching
   const redis = require('redis');
   const client = redis.createClient();
   
   // Cache frequently accessed data
   app.get('/api/posts/trending', async (req, res) => {
     const cached = await client.get('trending_posts');
     if (cached) {
       return res.json(JSON.parse(cached));
     }
     // ... fetch from database
   });
   ```

## Scaling Considerations

### Horizontal Scaling

1. **Load balancing**
   ```nginx
   upstream backend {
       server backend1:5000;
       server backend2:5000;
       server backend3:5000;
   }
   ```

2. **Database sharding**
   ```javascript
   // Shard by user ID
   const shard = user.id % 3;
   const db = databases[shard];
   ```

### Vertical Scaling

1. **Resource monitoring**
   ```bash
   # Monitor CPU and memory
   htop
   
   # Monitor disk usage
   df -h
   ```

2. **Auto-scaling**
   ```yaml
   # Kubernetes HPA
   apiVersion: autoscaling/v2
   kind: HorizontalPodAutoscaler
   metadata:
     name: backend-hpa
   spec:
     scaleTargetRef:
       apiVersion: apps/v1
       kind: Deployment
       name: backend
     minReplicas: 2
     maxReplicas: 10
     metrics:
     - type: Resource
       resource:
         name: cpu
         target:
           type: Utilization
           averageUtilization: 70
   ```
