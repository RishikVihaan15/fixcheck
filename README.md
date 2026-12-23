# Civic issue follow-through: backend starter

## Run
1. `cd server && npm install`
2. `cp .env.example .env`, then fill in MongoDB Atlas, Cloudinary and Google client ID.
3. `npm run dev`

## Endpoints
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
