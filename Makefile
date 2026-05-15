.PHONY: install dev test build migrate help

# Default target
help:
	@echo "Hydrology Simulation Platform — Available targets:"
	@echo ""
	@echo "  install   Install all Python and Node.js dependencies"
	@echo "  dev       Start backend and frontend development servers"
	@echo "  test      Run all backend and frontend tests"
	@echo "  build     Build the frontend for production"
	@echo "  migrate   Run Django database migrations"
	@echo ""

install:
	@echo "Installing Python dependencies..."
	pip install -r requirements.txt
	@echo "Installing Node.js dependencies..."
	cd frontend && npm install
	@echo "Done."

dev:
	@echo "Starting development servers..."
	@echo "Backend: http://localhost:8000"
	@echo "Frontend: http://localhost:5173"
	@trap 'kill 0' SIGINT; \
	  (cd backend && python manage.py runserver) & \
	  (cd frontend && npm run dev) & \
	  wait

test:
	@echo "Running backend tests..."
	cd backend && python manage.py test
	@echo "Running frontend tests..."
	cd frontend && npm run test

build:
	@echo "Building frontend for production..."
	cd frontend && npm run build
	@echo "Collecting Django static files..."
	cd backend && python manage.py collectstatic --noinput
	@echo "Build complete."

migrate:
	@echo "Running Django migrations..."
	cd backend && python manage.py migrate
	@echo "Seeding presets..."
	cd backend && python manage.py seed_presets
	@echo "Migrations complete."
