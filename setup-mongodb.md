# MongoDB Setup Instructions

## 🚨 Important: You need to update your MongoDB connection string

The current connection string in your `.env.local` file is a placeholder. Follow these steps to set up your MongoDB database:

### Option 1: MongoDB Atlas (Recommended)

1. **Go to [MongoDB Atlas](https://cloud.mongodb.com/)**
2. **Create a free account** or sign in
3. **Create a new cluster** (select the free tier)
4. **Create a database user:**
   - Go to "Database Access" in the left sidebar
   - Click "Add New Database User"
   - Choose "Password" authentication
   - Create a username and strong password
   - Grant "Read and write to any database" privileges

5. **Get your connection string:**
   - Go to "Clusters" in the left sidebar
   - Click "Connect" on your cluster
   - Choose "Connect your application"
   - Copy the connection string

6. **Update your `.env.local` file:**
   ```
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-name>.mongodb.net/ai-prompt-marketplace?retryWrites=true&w=majority
   ```
   
   Replace:
   - `<username>` with your database username
   - `<password>` with your database password
   - `<cluster-name>` with your cluster name

### Option 2: Local MongoDB

If you prefer to run MongoDB locally:

1. **Install MongoDB Community Edition** from [mongodb.com](https://www.mongodb.com/try/download/community)
2. **Start MongoDB service**
3. **Update your `.env.local` file:**
   ```
   MONGODB_URI=mongodb://localhost:27017/ai-prompt-marketplace
   ```

### Setting up OAuth Providers (Optional)

To enable Google and GitHub authentication, you'll need to set up OAuth applications:

#### Google OAuth:
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URIs: `http://localhost:3000/api/auth/callback/google`
6. Update `.env.local`:
   ```
   GOOGLE_CLIENT_ID=your_google_client_id
   GOOGLE_CLIENT_SECRET=your_google_client_secret
   ```

#### GitHub OAuth:
1. Go to GitHub Settings > Developer settings > OAuth Apps
2. Create a new OAuth App
3. Set Authorization callback URL: `http://localhost:3000/api/auth/callback/github`
4. Update `.env.local`:
   ```
   GITHUB_CLIENT_ID=your_github_client_id
   GITHUB_CLIENT_SECRET=your_github_client_secret
   ```

### Cloudinary Setup (For Image Upload)

1. Create account at [Cloudinary](https://cloudinary.com/)
2. Get your credentials from the dashboard
3. Update `.env.local`:
   ```
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret
   ```

## ✅ Verification

After updating your MongoDB URI, restart your development server:
```bash
npm run dev
```

You should see:
- ✅ Connected to MongoDB (in the console)
- No more ENOTFOUND errors
- The app loads successfully at http://localhost:3000
