# ⚡ Quick Start Guide

Get PromptVault up and running in 5 minutes!

## Prerequisites

- Node.js 18+ installed
- PostgreSQL 14+ installed (or use Docker)
- Basic terminal knowledge

## 🚀 Quick Setup

### 1. Clone and Install

```bash
# Clone the repository
git clone <repository-url>
cd promptvault

# Install all dependencies
npm install
```

### 2. Start PostgreSQL

**Option A: Using Docker (Easiest)**
```bash
docker run --name promptvault-db \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=promptvault \
  -p 5432:5432 \
  -d postgres:14
```

**Option B: Using existing PostgreSQL**
```bash
# Create database
createdb promptvault
```

### 3. Setup Backend

```bash
cd apps/backend

# Copy environment file
cp .env.example .env

# The default .env is already configured for local development
# Just make sure PostgreSQL is running!

# Initialize database
npm run db:migrate
npm run db:generate
npm run db:seed
```

### 4. Start the Application

```bash
# Go back to root directory
cd ../..

# Start both frontend and backend
npm run dev
```

### 5. Open Your Browser

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001

### 6. Login

Use the seeded admin account:
- **Email**: admin@promptvault.com
- **Password**: admin123

## 🎯 What's Next?

### Create Your First Prompt

1. Click "Create New Prompt" from the dashboard
2. Give it a title like "Email Writer"
3. Add your prompt with variables: `Write an email about {{topic}}`
4. Save it!

### Add an API Key

1. Go to Settings → API Keys
2. Click "Add API Key"
3. Select a provider (OpenAI, Claude, etc.)
4. Paste your API key
5. Give it a nickname

### Test in Playground

1. Navigate to Playground
2. Select your prompt
3. Fill in the variables
4. Choose an AI model
5. Click "Run"
6. Save the output!

## 🔧 Troubleshooting

### Port Already in Use

```bash
# Kill process on port 3001
lsof -ti:3001 | xargs kill -9

# Kill process on port 5173
lsof -ti:5173 | xargs kill -9
```

### Database Connection Error

Make sure PostgreSQL is running:
```bash
# Check if Docker container is running
docker ps | grep promptvault-db

# Or check local PostgreSQL
pg_isready
```

### Reset Everything

```bash
# Reset database
cd apps/backend
npx prisma migrate reset

# Reinstall dependencies
cd ../..
rm -rf node_modules apps/*/node_modules
npm install
```

## 📱 Using OAuth (Optional)

### Setup Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create OAuth credentials
3. Add to `apps/backend/.env`:
   ```
   GOOGLE_CLIENT_ID="your-client-id"
   GOOGLE_CLIENT_SECRET="your-client-secret"
   ```
4. Restart the backend

### Setup GitHub OAuth

1. Go to [GitHub Settings](https://github.com/settings/developers)
2. Create OAuth App
3. Add to `apps/backend/.env`:
   ```
   GITHUB_CLIENT_ID="your-client-id"
   GITHUB_CLIENT_SECRET="your-client-secret"
   ```
4. Restart the backend

## 🎨 Customization

### Change Theme

Click the sun/moon icon in the top right to toggle dark/light mode.

### Update User Profile

1. Go to Settings → Profile
2. Update name, bio, avatar
3. Click "Save Changes"

## 📚 Learn More

- [Full README](./README.md) - Complete documentation
- [Development Guide](./DEVELOPMENT.md) - Detailed dev guide
- [API Documentation](./README.md#-api-documentation) - API endpoints

## 🆘 Need Help?

- Check the [Development Guide](./DEVELOPMENT.md)
- Open an issue on GitHub
- Review error logs in the terminal

---

**You're all set! Start building your prompt library! 🎉**
