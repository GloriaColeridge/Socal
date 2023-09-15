# BlockSocial - Decentralized Social Platform

A comprehensive blockchain-based social platform that combines Web3 technology with traditional social media features, providing users with data ownership, content incentives, and decentralized governance.

## 🌟 Features

### Core Features
- **Decentralized Identity (DID)**: Unique and autonomous user identities
- **Content Ownership**: Users own their data and content
- **Token Economy**: SOCIAL token rewards for content creation and engagement
- **IPFS Storage**: Decentralized content storage
- **Smart Contracts**: Automated reward distribution and governance
- **DAO Governance**: Community-driven platform decisions

### Social Features
- **Posts & Comments**: Create and interact with content
- **User Profiles**: Customizable profiles with social scores
- **Following System**: Connect with other users
- **Hashtags & Mentions**: Content discovery and tagging
- **Real-time Notifications**: Stay updated with activities
- **Content Moderation**: Community-driven moderation

### Web3 Features
- **Wallet Integration**: MetaMask, WalletConnect support
- **Token Transfers**: Send and receive SOCIAL tokens
- **NFT Support**: Create and trade content as NFTs
- **Governance Voting**: Participate in platform decisions
- **Staking**: Stake tokens for additional rewards

## 🏗️ Architecture

### Frontend (React + Vite)
- **Framework**: React 18 with Vite
- **State Management**: Context API + Custom Hooks
- **Web3 Integration**: ethers.js
- **UI Components**: Custom component library
- **Routing**: React Router v6

### Backend (Node.js + Express)
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT tokens
- **File Storage**: IPFS integration
- **Caching**: Redis
- **Security**: Rate limiting, CORS, Helmet

### Smart Contracts (Solidity)
- **Token Contract**: ERC-20 SOCIAL token
- **Platform Contract**: Core social platform logic
- **Governance Contract**: DAO governance system
- **Vesting Contracts**: Token distribution management

### Infrastructure
- **Blockchain**: Ethereum (with Polygon support)
- **Storage**: IPFS for decentralized content
- **Deployment**: Docker containers
- **Monitoring**: Comprehensive logging and metrics

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB
- Redis
- IPFS node (or Infura)
- Ethereum wallet

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/GloriaColeridge/new_project.git
   cd new_project
   ```

2. **Install dependencies**
   ```bash
   # Install root dependencies
   npm install
   
   # Install frontend dependencies
   cd frontend && npm install && cd ..
   
   # Install backend dependencies
   cd backend && npm install && cd ..
   
   # Install contract dependencies
   cd contracts && npm install && cd ..
   ```

3. **Configure environment**
   ```bash
   cp env.example .env
   # Edit .env with your configuration
   ```

4. **Start services**
   ```bash
   # Using Docker Compose
   docker-compose up -d
   
   # Or manually
   # Start MongoDB and Redis
   # Deploy smart contracts
   # Start backend and frontend
   ```

5. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - API Documentation: http://localhost:5000/api-docs

## 📁 Project Structure

```
blockchain-social-platform/
├── frontend/                 # React frontend application
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/          # Page components
│   │   ├── contexts/       # React contexts
│   │   ├── hooks/          # Custom hooks
│   │   ├── services/       # API services
│   │   └── utils/          # Utility functions
│   └── public/             # Static assets
├── backend/                 # Node.js backend API
│   ├── src/
│   │   ├── controllers/    # Route controllers
│   │   ├── models/         # Database models
│   │   ├── routes/         # API routes
│   │   ├── middleware/     # Custom middleware
│   │   ├── services/       # Business logic services
│   │   └── utils/          # Utility functions
│   └── test/               # Backend tests
├── contracts/               # Smart contracts
│   ├── contracts/          # Solidity contracts
│   ├── scripts/            # Deployment scripts
│   └── test/               # Contract tests
├── docs/                   # Documentation
├── scripts/                # Utility scripts
└── docker-compose.yml      # Docker configuration
```

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
# Database
MONGODB_URI=mongodb://localhost:27017/blockchain-social
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRE=30d

# IPFS
IPFS_HOST=ipfs.infura.io
IPFS_PROJECT_ID=your-infura-project-id
IPFS_PROJECT_SECRET=your-infura-project-secret

# Blockchain
PRIVATE_KEY=your-private-key
INFURA_API_KEY=your-infura-api-key

# Server
PORT=5000
NODE_ENV=development
```

### Smart Contract Deployment

1. **Configure network**
   ```bash
   cd contracts
   # Update hardhat.config.js with your network settings
   ```

2. **Deploy contracts**
   ```bash
   npx hardhat compile
   npx hardhat run scripts/deploy.js --network <network>
   ```

3. **Update environment variables**
   ```bash
   # Add deployed contract addresses to .env
   SOCIAL_TOKEN_ADDRESS=0x...
   SOCIAL_PLATFORM_ADDRESS=0x...
   GOVERNANCE_ADDRESS=0x...
   ```

## 🧪 Testing

### Backend Tests
```bash
cd backend
npm test
```

### Frontend Tests
```bash
cd frontend
npm test
```

### Smart Contract Tests
```bash
cd contracts
npx hardhat test
```

## 📚 API Documentation

The API documentation is available at `/api-docs` when running the backend server.

### Key Endpoints

- **Authentication**: `/api/auth/*`
- **Posts**: `/api/posts/*`
- **Users**: `/api/users/*`
- **Comments**: `/api/comments/*`
- **Tokens**: `/api/tokens/*`
- **IPFS**: `/api/ipfs/*`

## 🔒 Security

- **Rate Limiting**: Prevents abuse and spam
- **Input Validation**: Sanitizes all user inputs
- **XSS Protection**: Prevents cross-site scripting
- **SQL Injection Protection**: Secures database queries
- **CORS Configuration**: Controls cross-origin requests
- **JWT Authentication**: Secure user sessions

## 🚀 Deployment

### Docker Deployment
```bash
docker-compose up -d
```

### Manual Deployment
1. Build frontend: `cd frontend && npm run build`
2. Start backend: `cd backend && npm start`
3. Deploy contracts to your preferred network
4. Configure reverse proxy (nginx)

### Production Considerations
- Use environment-specific configurations
- Set up monitoring and logging
- Configure SSL certificates
- Set up database backups
- Implement health checks

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Documentation**: Check the `/docs` folder
- **Issues**: Create an issue on GitHub
- **Discord**: Join our community server
- **Email**: support@blocksocial.com

## 🗺️ Roadmap

### Phase 1: Foundation ✅
- [x] Basic project structure
- [x] User authentication
- [x] Wallet integration
- [x] Core smart contracts

### Phase 2: Core Features ✅
- [x] Content creation and interaction
- [x] Token economy implementation
- [x] IPFS integration
- [x] User profiles and following

### Phase 3: Advanced Features
- [ ] NFT marketplace
- [ ] Advanced governance features
- [ ] Mobile applications
- [ ] Cross-chain support

### Phase 4: Ecosystem
- [ ] Developer API
- [ ] Third-party integrations
- [ ] Analytics dashboard
- [ ] Enterprise features

## 🙏 Acknowledgments

- OpenZeppelin for smart contract libraries
- IPFS for decentralized storage
- React and Vite communities
- Ethereum Foundation
- All contributors and supporters

---

**Built with ❤️ by the BlockSocial Team**

*Empowering users through decentralized social media*