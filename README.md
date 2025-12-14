# PromptVault 🔐

A modern, full-stack AI Prompt Management and Library application with BYOK (Bring Your Own Key) support, output management, and enhancement capabilities.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue.svg)

## 🚀 Features

### 🔐 Authentication & User Management
- **Email/Password Authentication** with JWT tokens
- **OAuth Integration** (Google, GitHub)
- **Password Reset** via email
- **Email Verification**
- **Session Management** with refresh tokens
- **User Roles**: Free, Pro, Admin
- **Profile Management** with avatar support

### 📚 Prompt Management
- **Rich Prompt Editor** with Markdown support
- **Variable Placeholders** ({{variable_name}})
- **Folders & Collections** (nested up to 3 levels)
- **Tags & Categories**
- **Visibility Controls** (Private, Public, Team)
- **Version History** tracking
- **Search & Filtering**
- **Favorites/Starred** prompts
- **Template Library** with community templates

### 🤖 BYOK (Bring Your Own Key) System
Support for multiple AI providers:
- ✅ **OpenAI** (GPT-3.5, GPT-4, GPT-4-turbo)
- ✅ **Anthropic Claude** (Claude 3 Haiku, Sonnet, Opus)
- ✅ **Google Gemini** (Gemini Pro)
- ✅ **Groq** (Llama, Mixtral - Free tier)
- ✅ **OpenRouter** (Multi-model access)
- ✅ **Mistral AI**

Features:
- Encrypted API key storage
- Key validation
- Usage tracking
- Cost estimation
- Multiple keys per provider

### 💾 Output Management
- **Save & Organize** AI outputs
- **Link outputs** to source prompts
- **Token usage** tracking
- **Cost calculation**
- **Search & Filter** outputs
- **Export** (TXT, MD, JSON, PDF)
- **Star/Rating** system
- **Side-by-side comparison**

### ✨ Output Enhancement
- **Grammar & Style** (via LanguageTool API - Free)
- **Summary Generation** (via Groq - Free)
- **Translation** (via LibreTranslate - Free)
- **Tone Adjustment** (Formal, Casual, Technical)
- **Format Conversion** (Bullets, Numbered lists)
- **Enhancement History** with undo

### 🎨 Modern UI/UX
- **Dark/Light Mode**
- **Responsive Design** (Mobile, Tablet, Desktop)
- **Command Palette** (Cmd/Ctrl + K)
- **Keyboard Shortcuts**
- **Clean, Modern Design** (Notion/Linear aesthetic)

## 🏗️ Tech Stack

### Backend
- **Node.js** + **Express** + **TypeScript**
- **PostgreSQL** with **Prisma ORM**
- **JWT** authentication with **Passport.js**
- **OAuth** (Google, GitHub)
- **NodeMailer** for emails
- **Crypto-JS** for encryption

### Frontend
- **React 18** + **TypeScript**
- **Vite** for blazing-fast builds
- **React Router** for routing
- **Zustand** for state management
- **TanStack Query** for data fetching
- **Tailwind CSS** for styling
- **Headless UI** for components
- **React Hook Form** for forms
- **React Hot Toast** for notifications

## 📦 Installation

### Prerequisites
- Node.js 18+ 
- PostgreSQL 14+
- npm or yarn

### 1. Clone the repository
```bash
git clone <repository-url>
cd promptvault
```

### 2. Install dependencies
```bash
npm install
```

### 3. Setup Backend

#### Configure Environment Variables
```bash
cd apps/backend
cp .env.example .env
```

Edit `.env` with your configuration:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/promptvault"
JWT_SECRET="your-secret-key"
GOOGLE_CLIENT_ID="your-google-client-id"
GITHUB_CLIENT_ID="your-github-client-id"
EMAIL_HOST="smtp.gmail.com"
EMAIL_USER="your-email@gmail.com"
EMAIL_PASSWORD="your-app-password"
ENCRYPTION_KEY="your-32-character-encryption-key"
```

#### Initialize Database
```bash
cd apps/backend
npm run db:migrate
npm run db:generate
```

### 4. Start Development Servers

#### Option 1: Start both frontend and backend
```bash
npm run dev
```

#### Option 2: Start separately
```bash
# Terminal 1 - Backend
npm run dev:backend

# Terminal 2 - Frontend
npm run dev:frontend
```

The application will be available at:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001

## 🗄️ Database Schema

### Core Tables
- **Users** - User accounts with OAuth support
- **ApiKeys** - Encrypted API keys for AI providers
- **Folders** - Hierarchical folder structure
- **Prompts** - Prompt templates with versioning
- **PromptVersions** - Version history
- **Outputs** - Saved AI outputs
- **OutputEnhancements** - Enhancement history
- **UserPreferences** - User settings
- **UsageLogs** - Usage tracking

## 📖 API Documentation

### Authentication Endpoints
```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/logout
POST   /api/auth/refresh
GET    /api/auth/me
POST   /api/auth/verify-email
POST   /api/auth/forgot-password
POST   /api/auth/reset-password
GET    /api/auth/google
GET    /api/auth/github
```

### Prompt Endpoints
```
GET    /api/prompts
GET    /api/prompts/:id
POST   /api/prompts
PUT    /api/prompts/:id
DELETE /api/prompts/:id
POST   /api/prompts/:id/clone
GET    /api/prompts/templates
```

### Output Endpoints
```
POST   /api/outputs/execute
GET    /api/outputs
GET    /api/outputs/:id
PUT    /api/outputs/:id
DELETE /api/outputs/:id
```

### Enhancement Endpoints
```
POST   /api/enhancements/:outputId/enhance
GET    /api/enhancements/:outputId/enhancements
```

## 🚀 Deployment

### Backend Deployment

1. **Build the backend**
```bash
cd apps/backend
npm run build
```

2. **Set production environment variables**

3. **Run migrations**
```bash
npm run db:migrate
```

4. **Start the server**
```bash
npm start
```

### Frontend Deployment

1. **Build the frontend**
```bash
cd apps/frontend
npm run build
```

2. **Deploy the `dist` folder** to your hosting provider:
   - Vercel
   - Netlify
   - AWS S3 + CloudFront
   - Digital Ocean

## 🔒 Security Features

- JWT token authentication
- Password hashing with bcrypt
- API key encryption (AES)
- Rate limiting
- CORS protection
- SQL injection prevention (Prisma)
- XSS protection
- CSRF protection

## 📊 User Limits

### Free Tier
- 50 prompts maximum
- 100 outputs per month
- All features available

### Pro Tier
- Unlimited prompts
- 1000 outputs per month
- Priority support

### Admin
- Full system access
- User management
- Template approval

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- OpenAI, Anthropic, Google for AI APIs
- LanguageTool for grammar checking
- LibreTranslate for translations
- Groq for free AI inference

## 📞 Support

For support, email support@promptvault.com or open an issue on GitHub.

---

**Built with ❤️ using modern web technologies**
