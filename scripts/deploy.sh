#!/bin/bash

# Blockchain Social Platform Deployment Script
# This script deploys the entire platform including smart contracts, backend, and frontend

set -e

echo "🚀 Starting Blockchain Social Platform Deployment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if required tools are installed
check_dependencies() {
    print_status "Checking dependencies..."
    
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js 18+ and try again."
        exit 1
    fi
    
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed. Please install npm and try again."
        exit 1
    fi
    
    if ! command -v docker &> /dev/null; then
        print_warning "Docker is not installed. Docker is required for full deployment."
    fi
    
    if ! command -v docker-compose &> /dev/null; then
        print_warning "Docker Compose is not installed. Docker Compose is required for full deployment."
    fi
    
    print_success "Dependencies check completed"
}

# Install dependencies
install_dependencies() {
    print_status "Installing dependencies..."
    
    # Install root dependencies
    npm install
    
    # Install frontend dependencies
    cd frontend
    npm install
    cd ..
    
    # Install backend dependencies
    cd backend
    npm install
    cd ..
    
    # Install contract dependencies
    cd contracts
    npm install
    cd ..
    
    print_success "Dependencies installed successfully"
}

# Deploy smart contracts
deploy_contracts() {
    print_status "Deploying smart contracts..."
    
    cd contracts
    
    # Compile contracts
    print_status "Compiling smart contracts..."
    npx hardhat compile
    
    # Run tests
    print_status "Running contract tests..."
    npx hardhat test
    
    # Deploy to network (default: localhost)
    print_status "Deploying contracts to network..."
    npx hardhat run scripts/deploy.js --network localhost
    
    print_success "Smart contracts deployed successfully"
    cd ..
}

# Build frontend
build_frontend() {
    print_status "Building frontend..."
    
    cd frontend
    npm run build
    cd ..
    
    print_success "Frontend built successfully"
}

# Start services with Docker Compose
start_services() {
    print_status "Starting services with Docker Compose..."
    
    if command -v docker-compose &> /dev/null; then
        docker-compose up -d
        print_success "Services started successfully"
    else
        print_warning "Docker Compose not available. Please start services manually."
    fi
}

# Run tests
run_tests() {
    print_status "Running tests..."
    
    # Backend tests
    cd backend
    npm test
    cd ..
    
    # Frontend tests
    cd frontend
    npm test -- --coverage --watchAll=false
    cd ..
    
    print_success "All tests passed"
}

# Setup environment
setup_environment() {
    print_status "Setting up environment..."
    
    if [ ! -f .env ]; then
        cp env.example .env
        print_warning "Environment file created from example. Please update with your configuration."
    fi
    
    # Create necessary directories
    mkdir -p logs
    mkdir -p uploads
    
    print_success "Environment setup completed"
}

# Main deployment function
main() {
    echo "=========================================="
    echo "Blockchain Social Platform Deployment"
    echo "=========================================="
    
    check_dependencies
    setup_environment
    install_dependencies
    run_tests
    deploy_contracts
    build_frontend
    start_services
    
    echo "=========================================="
    print_success "Deployment completed successfully!"
    echo "=========================================="
    echo ""
    echo "🌐 Frontend: http://localhost:3000"
    echo "🔧 Backend API: http://localhost:5000"
    echo "📊 API Health: http://localhost:5000/health"
    echo "🗄️  MongoDB: mongodb://localhost:27017"
    echo "🔴 Redis: redis://localhost:6379"
    echo ""
    echo "📚 Next steps:"
    echo "1. Update .env file with your configuration"
    echo "2. Configure IPFS settings"
    echo "3. Set up blockchain network connection"
    echo "4. Deploy to production environment"
    echo ""
}

# Run main function
main "$@"
