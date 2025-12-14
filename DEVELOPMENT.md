# Development Guide

## 🛠️ Setup Development Environment

### 1. Install Dependencies
```bash
npm install
```

### 2. Setup PostgreSQL Database

#### Using Docker (Recommended)
```bash
docker run --name promptvault-db \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=promptvault \
  -p 5432:5432 \
  -d postgres:14
```

#### Or install PostgreSQL locally
- Download from: https://www.postgresql.org/download/
- Create database: `createdb promptvault`

### 3. Configure Environment Variables

Copy the example environment file:
```bash
cd apps/backend
cp .env.example .env
```

Update the `.env` file with your credentials.

### 4. Initialize Database

Run migrations and seed data:
```bash
cd apps/backend
npm run db:migrate
npm run db:generate
npm run db:seed
```

### 5. Start Development Servers

```bash
# From root directory
npm run dev
```

Or start separately:
```bash
# Terminal 1 - Backend
npm run dev:backend

# Terminal 2 - Frontend  
npm run dev:frontend
```

## 📁 Project Structure

```
promptvault/
├── apps/
│   ├── backend/                # Backend API
│   │   ├── src/
│   │   │   ├── config/        # Configuration files
│   │   │   ├── middleware/    # Express middleware
│   │   │   ├── routes/        # API routes
│   │   │   ├── utils/         # Utility functions
│   │   │   └── index.ts       # Entry point
│   │   ├── prisma/
│   │   │   ├── schema.prisma  # Database schema
│   │   │   └── seed.ts        # Seed data
│   │   └── package.json
│   │
│   └── frontend/              # React Frontend
│       ├── src/
│       │   ├── components/    # Reusable components
│       │   ├── pages/         # Page components
│       │   ├── store/         # Zustand stores
│       │   ├── lib/           # Utilities & API client
│       │   ├── App.tsx        # Main app component
│       │   └── main.tsx       # Entry point
│       └── package.json
│
└── package.json               # Root package.json
```

## 🗄️ Database Management

### View Database
```bash
npm run db:studio
```

### Create Migration
```bash
cd apps/backend
npx prisma migrate dev --name migration_name
```

### Reset Database
```bash
cd apps/backend
npx prisma migrate reset
```

### Update Schema
1. Edit `apps/backend/prisma/schema.prisma`
2. Run `npm run db:migrate`
3. Run `npm run db:generate`

## 🔑 OAuth Setup

### Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URI: `http://localhost:3001/api/auth/google/callback`
6. Copy Client ID and Secret to `.env`

### GitHub OAuth

1. Go to [GitHub Developer Settings](https://github.com/settings/developers)
2. Create a new OAuth App
3. Set Authorization callback URL: `http://localhost:3001/api/auth/github/callback`
4. Copy Client ID and Secret to `.env`

## 📧 Email Setup

### Using Gmail

1. Enable 2-factor authentication
2. Generate an App Password
3. Add to `.env`:
   ```
   EMAIL_HOST="smtp.gmail.com"
   EMAIL_PORT=587
   EMAIL_USER="your-email@gmail.com"
   EMAIL_PASSWORD="your-app-password"
   ```

### Using Other Providers

Configure SMTP settings in `.env` for:
- SendGrid
- Mailgun
- AWS SES
- Any SMTP provider

## 🔐 API Key Providers

### OpenAI
- Get API key: https://platform.openai.com/api-keys
- Models: gpt-3.5-turbo, gpt-4, gpt-4-turbo

### Anthropic Claude
- Get API key: https://console.anthropic.com/
- Models: claude-3-haiku, claude-3-sonnet, claude-3-opus

### Google Gemini
- Get API key: https://makersuite.google.com/app/apikey
- Models: gemini-pro, gemini-pro-vision

### Groq (Free Tier)
- Get API key: https://console.groq.com/
- Models: llama3-8b-8192, mixtral-8x7b-32768

## 🧪 Testing

### Test User Accounts

After seeding, you can login with:
- **Email**: admin@promptvault.com
- **Password**: admin123
- **Role**: ADMIN

### API Testing with cURL

```bash
# Register
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","name":"Test User"}'

# Login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

## 🐛 Debugging

### Backend Debugging

Add breakpoints in VS Code:
1. Create `.vscode/launch.json`:
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Debug Backend",
      "runtimeExecutable": "npm",
      "runtimeArgs": ["run", "dev:backend"],
      "skipFiles": ["<node_internals>/**"]
    }
  ]
}
```

### Check Logs

Backend logs are output to console. Check for:
- Database connection errors
- Authentication issues
- API errors

### Common Issues

#### Database Connection Error
```
Error: Can't reach database server
```
**Solution**: Make sure PostgreSQL is running and credentials are correct

#### Port Already in Use
```
Error: listen EADDRINUSE :::3001
```
**Solution**: Kill process using port or change PORT in `.env`

#### OAuth Callback Error
**Solution**: Check callback URLs match in OAuth provider settings

## 📝 Code Style

### Backend (TypeScript)
- Use async/await for asynchronous operations
- Use Prisma for database queries
- Handle errors with try-catch blocks
- Return consistent JSON responses

### Frontend (React + TypeScript)
- Use functional components with hooks
- Use TypeScript interfaces for props
- Follow React best practices
- Use Tailwind CSS for styling

## 🚀 Building for Production

### Backend
```bash
cd apps/backend
npm run build
npm start
```

### Frontend
```bash
cd apps/frontend
npm run build
```

The build output will be in `apps/frontend/dist/`

## 📊 Monitoring

### Database Queries
Use Prisma Studio to monitor database:
```bash
npm run db:studio
```

### API Performance
Check request logs in terminal output

### Usage Stats
Use the `/api/users/stats` endpoint to monitor usage

## 🔒 Security Checklist

- [ ] Change default JWT secrets
- [ ] Use strong encryption key (32 characters)
- [ ] Enable HTTPS in production
- [ ] Set secure cookie flags
- [ ] Configure CORS properly
- [ ] Rate limit API endpoints
- [ ] Validate all user inputs
- [ ] Sanitize database queries
- [ ] Keep dependencies updated

## 📚 Additional Resources

- [Prisma Documentation](https://www.prisma.io/docs/)
- [React Documentation](https://react.dev/)
- [Express Documentation](https://expressjs.com/)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)

## 🆘 Getting Help

If you encounter issues:
1. Check the error logs
2. Review this guide
3. Check GitHub Issues
4. Ask in Discussions

---

Happy coding! 🎉
