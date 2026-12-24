# FixCheck - Civic Issue Reporting & Tracking

A full-stack application for reporting, tracking, and verifying civic issues like garbage collection and street lights. Features include photo uploads, geolocation, community verification, and social sharing.

## Tech Stack

**Backend:**
- Node.js + Express
- MongoDB with Mongoose
- Google OAuth for authentication
- Cloudinary for image storage
- Sharp for image processing

**Frontend:**
- React + Vite
- React Router for routing
- Tailwind CSS for styling
- React Leaflet for maps
- Google Identity Services for auth

## Quick Start

### Backend

1. Install dependencies:
```bash
cd server
npm install
```

2. Configure environment:
```bash
cp .env.example .env
# Fill in MongoDB Atlas, Cloudinary and Google OAuth credentials
```

3. Run development server:
```bash
npm run dev
```

### Frontend

1. Install dependencies:
```bash
cd client
npm install
```

2. Configure environment:
```bash
cp .env.example .env
# Set API URL and optionally Google Client ID
```

3. Run development server:
```bash
npm run dev
```

The app will run on http://localhost:5173

## Development Mode

For quick testing without Google OAuth, set `DEV_AUTH=true` in `server/.env` and leave `VITE_GOOGLE_CLIENT_ID` empty in `client/.env`. This enables mock authentication.

## API Endpoints
- `POST /api/issues` — create an issue (multipart: `category`, `lat`, `lng`, `photo`, optional `description`, `complaintNumber`)
- `GET /api/issues/nearby?lat=...&lng=...&radius=1000&category=...&status=...` — find issues using `$near` with `$maxDistance` (default `1000` m, max `10000` m), capped at 50 results, excluding `reporter`
- `GET /api/issues/:id` — get issue details with `confirmationsCount`, `flagsCount`, and current-round `votes`
- `POST /api/issues/:id/confirm` — confirm an existing issue ("me too"); one per user, cannot confirm your own issue
- `POST /api/issues/:id/mark-fixed` — transition `open`/`reopened` issue to `marked_fixed` for community verification
- `POST /api/issues/:id/vote` — vote `{ "fixed": true | false }` on a `marked_fixed` issue (one vote per user per round; at 3 "yes" votes with a majority it becomes `verified`, at 3 "no" votes with a majority it becomes `reopened` and increments `round`)
- `POST /api/issues/:id/flag` — flag an issue with optional `{ "reason": "..." }` (one per user)
- `DELETE /api/issues/:id` — delete an issue (only the reporter or a user with `role: "admin"`), cleaning up confirmations, votes, flags, and its Cloudinary photo

## Test without sign-in
Set `DEV_AUTH=true` in `.env` (works only with `NODE_ENV=development`), then:

    curl -F category=garbage -F lat=12.9716 -F lng=77.5946 -F photo=@test.jpg http://localhost:4000/api/issues
    curl "http://localhost:4000/api/issues/nearby?lat=12.9716&lng=77.5946&radius=1000"
    curl http://localhost:4000/api/issues/<id>
    curl -X POST -H "x-dev-user: neighbor-1" http://localhost:4000/api/issues/<id>/confirm
    curl -X POST http://localhost:4000/api/issues/<id>/mark-fixed
    curl -X POST -H "Content-Type: application/json" -H "x-dev-user: neighbor-1" -d "{\"fixed\":true}" http://localhost:4000/api/issues/<id>/vote
    curl -X POST -H "Content-Type: application/json" -H "x-dev-user: neighbor-1" -d "{\"reason\":\"duplicate\"}" http://localhost:4000/api/issues/<id>/flag
    curl -X DELETE http://localhost:4000/api/issues/<id>

In Windows PowerShell 5.1, use `curl.exe` instead of `curl`. Optional `x-dev-user` header simulates different users only when `NODE_ENV=development` and `DEV_AUTH=true`.

Never set `NODE_ENV=development` on the deployed server.


## Features

### For Users
- **Report Issues**: Upload photos, pin locations on a map, add descriptions
- **View Nearby**: See issues on a list or interactive map
- **Confirm Issues**: Add "me too" to existing reports
- **Track Progress**: Monitor status changes (open → marked fixed → verified)
- **Community Verification**: Vote on whether issues are truly fixed
- **Share**: Share issues via WhatsApp with Open Graph previews
- **Flag**: Report inappropriate or duplicate issues

### For Developers
- **RESTful API** with comprehensive validation
- **Geospatial queries** using MongoDB's 2dsphere indexes
- **Rate limiting** to prevent abuse
- **Image optimization** with automatic resizing and compression
- **Comprehensive test suite** with Vitest and Supertest
- **CI/CD** with GitHub Actions

## Testing

Run backend tests:
```bash
cd server
npm test
```

Tests cover:
- Input validation
- Duplicate vote prevention
- Status transitions
- Authorization checks

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed instructions on deploying to:
- **Backend**: Render (or any Node.js host)
- **Frontend**: Vercel
- **Database**: MongoDB Atlas
- **Storage**: Cloudinary

## License

MIT
