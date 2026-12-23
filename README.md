# Civic issue follow-through: backend starter

## Run
1. `cd server && npm install`
2. `cp .env.example .env`, then fill in MongoDB Atlas, Cloudinary and Google client ID.
3. `npm run dev`

## Test without sign-in
Set `DEV_AUTH=true` in `.env` (works only with `NODE_ENV=development`), then:

    curl -F category=garbage -F lat=12.9716 -F lng=77.5946 -F photo=@test.jpg http://localhost:4000/api/issues
    curl http://localhost:4000/api/issues/<id>

Never set `NODE_ENV=development` on the deployed server.
