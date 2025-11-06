#!/bin/bash

# Books Management API Setup Script
# This script helps set up the project with all dependencies

set -e  # Exit on any error

echo "📚 Books Management API Setup"
echo "============================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️ $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️ $1${NC}"
}

# Check if Node.js is installed
check_node() {
    if command -v node &> /dev/null; then
        NODE_VERSION=$(node --version)
        print_status "Node.js is installed: $NODE_VERSION"
    else
        print_error "Node.js is not installed. Please install Node.js 14+ and try again."
        exit 1
    fi
}

# Check if npm is installed
check_npm() {
    if command -v npm &> /dev/null; then
        NPM_VERSION=$(npm --version)
        print_status "npm is installed: v$NPM_VERSION"
    else
        print_error "npm is not installed. Please install npm and try again."
        exit 1
    fi
}

# Install project dependencies
install_dependencies() {
    print_info "Installing project dependencies..."
    if npm install; then
        print_status "Dependencies installed successfully"
    else
        print_error "Failed to install dependencies"
        exit 1
    fi
}

# Check if MongoDB is running
check_mongodb() {
    print_info "Checking MongoDB connection..."
    if nc -z localhost 27017 2>/dev/null; then
        print_status "MongoDB is running on localhost:27017"
        return 0
    else
        print_warning "MongoDB is not running on localhost:27017"
        return 1
    fi
}

# Check if Redis is running
check_redis() {
    print_info "Checking Redis connection..."
    if nc -z localhost 6379 2>/dev/null; then
        print_status "Redis is running on localhost:6379"
        return 0
    else
        print_warning "Redis is not running on localhost:6379"
        return 1
    fi
}

# Setup MongoDB and Redis with Docker
setup_docker_services() {
    if command -v docker-compose &> /dev/null || command -v docker &> /dev/null; then
        print_info "Setting up MongoDB and Redis with Docker..."
        
        # Check if docker-compose exists, otherwise use docker compose
        if command -v docker-compose &> /dev/null; then
            DOCKER_COMPOSE_CMD="docker-compose"
        else
            DOCKER_COMPOSE_CMD="docker compose"
        fi
        
        if $DOCKER_COMPOSE_CMD up -d mongodb redis; then
            print_status "MongoDB and Redis started with Docker"
            
            # Wait for services to be ready
            print_info "Waiting for services to be ready..."
            sleep 10
            
            # Copy Docker environment file
            if cp .env.docker .env; then
                print_status "Environment configured for Docker services"
            else
                print_warning "Could not copy Docker environment file"
            fi
        else
            print_error "Failed to start Docker services"
            return 1
        fi
    else
        print_error "Docker is not installed. Please install Docker and try again, or set up MongoDB and Redis manually."
        return 1
    fi
}

# Create environment file if it doesn't exist
setup_environment() {
    if [ ! -f .env ]; then
        print_info "Creating environment file..."
        cp .env .env 2>/dev/null || echo "No template .env file found"
        print_warning "Please update the .env file with your database credentials"
    else
        print_status "Environment file already exists"
    fi
}

# Install additional dependencies
install_additional_deps() {
    print_info "Installing additional dependencies..."
    if npm install axios; then
        print_status "Additional dependencies installed"
    else
        print_warning "Could not install additional dependencies"
    fi
}

# Main setup function
main() {
    echo ""
    print_info "Starting setup process..."
    
    # Check prerequisites
    check_node
    check_npm
    
    # Install dependencies
    install_dependencies
    install_additional_deps
    
    # Check if services are running
    mongodb_running=$(check_mongodb && echo "true" || echo "false")
    redis_running=$(check_redis && echo "true" || echo "false")
    
    # If services are not running, try to start them with Docker
    if [ "$mongodb_running" = "false" ] || [ "$redis_running" = "false" ]; then
        print_info "Some services are not running. Attempting to start with Docker..."
        if setup_docker_services; then
            print_status "Docker services started successfully"
        else
            print_error "Could not start services with Docker"
            echo ""
            print_info "Manual setup required:"
            echo "1. Install and start MongoDB on port 27017"
            echo "2. Install and start Redis on port 6379"
            echo "3. Update the .env file with correct connection strings"
            exit 1
        fi
    fi
    
    # Setup environment
    setup_environment
    
    echo ""
    print_status "Setup completed successfully!"
    echo ""
    print_info "Next steps:"
    echo "1. Start the development server: npm run dev"
    echo "2. Seed the database (optional): npm run seed"
    echo "3. Run API tests: npm test"
    echo "4. Check health: curl http://localhost:3000/health"
    echo ""
    print_info "API will be available at: http://localhost:3000"
    print_info "MongoDB GUI (if Docker): http://localhost:8082"
    print_info "Redis GUI (if Docker): http://localhost:8081"
}

# Run main function
main
