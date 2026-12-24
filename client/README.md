# FixCheck Client

React frontend for the FixCheck civic issue reporting application.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables:
Copy `.env.example` to `.env` and fill in:
- `VITE_API_URL`: Backend API URL (default: http://localhost:4000)
- `VITE_APP_URL`: Frontend URL (default: http://localhost:5173)
- `VITE_GOOGLE_CLIENT_ID`: Optional Google OAuth Client ID (leave empty for dev mode)

3. Start development server:
```bash
npm run dev
```

The app will run on http://localhost:5173

## Features

- **Home Page** (`/`): View nearby issues on a list or map
- **Report Page** (`/report`): Report new issues with photo, location, and details
- **Issue Page** (`/issues/:id`): View issue details and take actions (confirm, vote, flag, etc.)

## Development Mode

When `VITE_GOOGLE_CLIENT_ID` is not set, the app runs in development mode with mock authentication. This allows testing without Google OAuth setup.

## Build for Production

```bash
npm run build
```

The built files will be in the `dist` directory.
