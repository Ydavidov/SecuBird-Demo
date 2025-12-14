.PHONY: build-wasm build serve run install backend frontend build-web copy-wasm

# ===== WASM SDK Commands =====
build-wasm:
	GOOS=js GOARCH=wasm go build -o bin/main.wasm

build:
	GOOS=js GOARCH=wasm go build -o bin/main.wasm
	
	cp $(shell go env GOROOT)/lib/wasm/wasm_exec.js bin/wasm_exec.js
	cp $(shell go env GOROOT)/lib/wasm/wasm_exec_node.js bin/wasm_exec_node.js
	cp $(shell go env GOROOT)/misc/wasm/wasm_exec.html bin/index.html

	sed -i "" 's/test.wasm/main.wasm/g' bin/index.html
	sed -i "" 's#../../lib/wasm/wasm_exec.js#./wasm_exec.js#g' bin/index.html

serve:
	go run ./server/main.go ./bin

run:
	go run main.go

# ===== Support Ticketing System Commands =====

# Install dependencies for both backend and frontend
install:
	cd backend && npm install
	cd web && npm install

# Copy WASM files to web public folder
copy-wasm:
	mkdir -p web/public/wasm
	cp bin/main.wasm web/public/wasm/
	cp bin/wasm_exec.js web/public/wasm/

# Run the backend API server (port 3001)
backend:
	cd backend && npm run dev

# Run the frontend dev server (port 5173)
frontend:
	cd web && npm run dev

# Run both backend and frontend (requires 'make install' first)
# Run these in separate terminal windows:
# Terminal 1: make backend
# Terminal 2: make frontend

# Build frontend for production
build-web:
	cd web && npm run build
