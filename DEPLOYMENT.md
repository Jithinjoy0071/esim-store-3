# eSIM Store 2 - Deployment Guide

## Quick Deployment to Dokploy

### Step 1: Download the Project

Download the project checkpoint from Manus and extract it to your local machine.

### Step 2: Create GitHub Repository

```bash
cd esim_store_2
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/esim-store-2.git
git push -u origin main
```

Or use GitHub Desktop to create and push the repository.

### Step 3: Deploy to Dokploy

1. Open your Dokploy dashboard: http://72.60.191.203:3000
2. Navigate to the "esim-store-2" project
3. Click **"Create Service"**
4. Select **"Application"**
5. Choose **"GitHub"** as the provider
6. Connect your GitHub repository
7. Select the `main` branch
8. Set build settings:
   - **Build Type**: Dockerfile
   - **Dockerfile Path**: ./Dockerfile
   - **Port**: 3000

### Step 4: Configure Environment Variables

Add these environment variables in Dokploy:

**Required:**
```
DATABASE_URL=mysql://user:password@host:3306/database
JWT_SECRET=your-random-secret-key-here
ESIM_ACCESS_CODE=22ed5153cf13448b9149784001d6743a
PAYPAL_CLIENT_ID=your-paypal-client-id
VITE_PAYPAL_CLIENT_ID=your-paypal-client-id
```

**OAuth (Manus Auth):**
```
VITE_APP_ID=your-app-id
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://oauth.manus.im
OWNER_OPEN_ID=your-owner-openid
OWNER_NAME=Your Name
```

**Built-in Services:**
```
BUILT_IN_FORGE_API_URL=https://forge-api.manus.im
BUILT_IN_FORGE_API_KEY=your-forge-api-key
```

**Optional:**
```
VITE_APP_TITLE=eSIM Store 2
VITE_APP_LOGO=https://your-logo-url.com/logo.png
VITE_ANALYTICS_ENDPOINT=your-analytics-endpoint
VITE_ANALYTICS_WEBSITE_ID=your-website-id
```

### Step 5: Setup Database

1. Create a MySQL/TiDB database
2. Update the `DATABASE_URL` environment variable
3. The schema will be created automatically on first run

### Step 6: Deploy

1. Click **"Deploy"** in Dokploy
2. Wait for the build to complete
3. Access your store at the provided URL

### Step 7: Initial Setup

1. Log in as admin (your OWNER_OPEN_ID will have admin role)
2. Go to `/admin`
3. Your eSIM Access API is already configured
4. Packages are already synced (hundreds of real eSIM plans)
5. Test the purchase flow

## Post-Deployment

### Sync More Packages

If you need to sync packages again:

```bash
docker exec -it <container-name> npx tsx scripts/sync-packages.ts
```

### Configure Domain

1. In Dokploy, go to your service settings
2. Add your custom domain
3. Enable SSL/TLS certificate

### Monitor

- Check logs in Dokploy dashboard
- Monitor orders in `/admin`
- Track revenue and sales

## Troubleshooting

### Build Fails

- Check that all environment variables are set
- Verify DATABASE_URL is correct
- Check Dokploy build logs

### Database Connection Error

- Verify DATABASE_URL format: `mysql://user:password@host:3306/database`
- Ensure database is accessible from Dokploy server
- Check firewall rules

### Packages Not Loading

- Run sync script: `npx tsx scripts/sync-packages.ts`
- Check ESIM_ACCESS_CODE is correct
- Verify API is accessible

## Support

For issues, check:
- Dokploy logs
- Application logs
- Database connection
- Environment variables

---

**Your eSIM Store 2 is ready to sell eSIMs worldwide! 🚀**

