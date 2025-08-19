# 🚀 Quick Start Guide

## Prerequisites
- Node.js 18+ installed
- MongoDB Atlas account (free tier available)

## 1. Environment Setup

1. Copy the environment template:
   ```bash
   cp .env.example .env.local
   ```

2. Update `.env.local` with your configuration:
   - **MONGODB_URI**: Get from MongoDB Atlas
   - **NEXTAUTH_SECRET**: Generate with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
   - **OAuth providers**: Optional (Google, GitHub)
   - **Cloudinary**: Optional (for image uploads)

## 2. MongoDB Atlas Setup

1. Go to [MongoDB Atlas](https://cloud.mongodb.com/)
2. Create a free account
3. Create a new cluster
4. Get your connection string:
   - Click "Connect" → "Connect your application"
   - Copy the connection string
   - Replace `<password>` with your database password
   - Replace `<dbname>` with `ai-prompt-marketplace`

## 3. Install Dependencies & Run

```bash
npm install
npm run dev
```

## 4. Development Mode (Without Database)

If you want to develop without setting up MongoDB immediately:
- The app will show "Database Connection Error" but won't crash
- All UI components will work
- You can set up the database later

## 5. Optional: OAuth Setup

### Google OAuth:
1. Go to [Google Console](https://console.developers.google.com/)
2. Create a new project
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add `http://localhost:3000/api/auth/callback/google` to redirect URIs

### GitHub OAuth:
1. Go to [GitHub Settings](https://github.com/settings/developers)
2. Create a new OAuth App
3. Authorization callback URL: `http://localhost:3000/api/auth/callback/github`

## Troubleshooting

- **Hydration errors**: Fixed with theme mounting check
- **Icon errors**: Fixed with proper lucide-react imports
- **Database errors**: Shows user-friendly message with setup tips
- **Build errors**: All TypeScript/ESLint issues resolved

See `FIXES_SUMMARY.md` for detailed information about resolved issues.
