# Deployment Guide

This guide covers deploying the FixCheck application to production.

## Backend Deployment (Render)

### 1. Create New Web Service

1. Go to [render.com](https://render.com) and create a new **Web Service**
2. Connect your GitHub repository
3. Configure the service:
   - **Name**: fixcheck-api (or your preferred name)
   - **Region**: Choose closest to your users
   - **Branch**: main
   - **Root Directory**: server
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`

### 2. Set Environment Variables

Add these in Render's Environment section:

```
NODE_ENV=production
PORT=4000
MONGODB_URI=<your-mongodb-atlas-uri>
GOOGLE_CLIENT_ID=<your-google-oauth-client-id>
CLOUDINARY_URL=<your-cloudinary-url>
CLIENT_ORIGIN=<your-vercel-app-url>
DEV_AUTH=false
```

**Important Notes:**
- `NODE_ENV` must be `production`
- `DEV_AUTH` must be `false` in production
- `CLIENT_ORIGIN` should be your Vercel domain (e.g., `https://your-app.vercel.app`)

### 3. Configure Express Trust Proxy

The code already includes:
```javascript
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}
```

This ensures Express correctly handles proxy headers from Render.

## Frontend Deployment (Vercel)

### 1. Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) and create a new project
2. Import your GitHub repository
3. Configure the project:
   - **Framework Preset**: Vite
   - **Root Directory**: client
   - **Build Command**: `npm run build`
   - **Output Directory**: dist

### 2. Set Environment Variables

Add these in Vercel's Environment Variables section:

```
VITE_API_URL=<your-render-backend-url>
VITE_APP_URL=<your-vercel-url>
VITE_GOOGLE_CLIENT_ID=<your-google-oauth-client-id>
```

Example:
```
VITE_API_URL=https://fixcheck-api.onrender.com
VITE_APP_URL=https://fixcheck.vercel.app
VITE_GOOGLE_CLIENT_ID=123456789-abcdef.apps.googleusercontent.com
```

### 3. Deploy

Click **Deploy** and Vercel will build and deploy your app.

## Google OAuth Configuration

### Update Authorized Origins and Redirect URIs

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to **APIs & Services** → **Credentials**
3. Edit your OAuth 2.0 Client ID
4. Add **Authorized JavaScript origins**:
   - `https://your-app.vercel.app`
   - `https://fixcheck-api.onrender.com`
5. Add **Authorized redirect URIs**:
   - `https://your-app.vercel.app`
6. Save changes

## MongoDB Atlas Configuration

1. Go to your MongoDB Atlas cluster
2. Navigate to **Network Access**
3. Add IP address `0.0.0.0/0` to allow connections from anywhere
   - For better security, add only Render's IP addresses
4. Navigate to **Database Access** and ensure your user has read/write permissions

## Cloudinary Configuration

No special configuration needed. Just ensure your `CLOUDINARY_URL` is correctly set in both environments.

## Verification Checklist

After deployment:

- [ ] Backend health check: Visit `https://your-api.onrender.com/api/issues/nearby?lat=12.9716&lng=77.5946`
- [ ] Frontend loads: Visit `https://your-app.vercel.app`
- [ ] Google Sign-In works
- [ ] Can create new issues with photo upload
- [ ] Map displays correctly
- [ ] Can view issue details
- [ ] Can perform actions (confirm, vote, flag, delete)
- [ ] Sharing links work: Visit `https://your-api.onrender.com/i/<issue-id>`

## Troubleshooting

### CORS Errors
- Verify `CLIENT_ORIGIN` in backend matches your Vercel URL exactly
- Check Google OAuth authorized origins include both frontend and backend URLs

### Authentication Errors
- Ensure `DEV_AUTH=false` in production
- Verify `GOOGLE_CLIENT_ID` is set correctly in both frontend and backend
- Check Google OAuth credentials are for the correct domain

### Image Upload Fails
- Verify `CLOUDINARY_URL` is correct
- Check Cloudinary quota hasn't been exceeded

### Database Connection Errors
- Verify MongoDB Atlas IP whitelist includes `0.0.0.0/0` or Render's IPs
- Check connection string is correct and user has proper permissions

## Continuous Deployment

Both Vercel and Render support automatic deployments:
- **Vercel**: Auto-deploys on push to `main` branch
- **Render**: Auto-deploys on push to `main` branch

The GitHub Actions workflow will run tests on every push to ensure code quality.

## Cost Estimates

- **MongoDB Atlas**: Free tier (512MB storage)
- **Cloudinary**: Free tier (25GB storage, 25GB bandwidth)
- **Render**: Free tier (750 hours/month, spins down after inactivity)
- **Vercel**: Free tier (unlimited bandwidth for non-commercial)
- **Google OAuth**: Free

All services offer free tiers sufficient for development and small-scale production use.
