

# Frontend

React + TypeScript frontend for the Mind Map AI application.

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Create a `.env` file in the Frontend directory:
   ```env
   VITE_API_BASE_URL=http://127.0.0.1:8000
   VITE_USER_ID=user_123
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Build for production:**
   ```bash
   npm run build
   ```

## Environment Variables

- `VITE_API_BASE_URL` - Backend API endpoint URL
- `VITE_USER_ID` - User ID for the session (MVP uses hardcoded user)

## Tech Stack

- React 18
- TypeScript
- Vite
- Tailwind CSS
- Shadcn/UI
- React Markdown  