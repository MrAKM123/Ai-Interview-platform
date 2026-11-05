# HireYou — Real-Time AI Interview Preparation Platform

> A production-quality, full-stack MERN & Generative AI platform designed to help candidates prepare for technical and behavioral interviews through real-time conversational AI, resume analysis, job description matching, and recruiter-grade scorecards.

---

## 🌟 Overview & Key Capabilities

- **Real-Time AI Mock Interviews**: Low-latency bi-directional voice and text interview simulation featuring turn-taking, trailing silence gating (VAD), and contextual follow-up questioning.
- **LLM-as-a-Judge Evaluation**: Post-interview performance grading powered by Google Gemini and Groq Llama with rubric-grounded scoring (0–100) and mandatory verbatim transcript quote citations.
- **Synchronized Recruiter Scorecard**: Interactive executive report dashboard with skill competency bars and quote-to-transcript synchronized highlighting.
- **Full Authentication System**: JWT-based authentication, bcrypt password hashing, session recovery, password reset with cryptographic tokens, and protected routes.
- **Candidate Profile & Calibration**: Personalized target position selection, seniority calibration (entry to lead), and adaptive technical skill profiling.
- **100% Free Tier Architecture**: Uses Google Gemini API (free tier), browser Web Speech API for voice, and local in-memory persistence fallback ensuring seamless execution even without a live MongoDB instance.

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: React 18 initialized via Vite
- **Routing**: React Router DOM v6
- **Styling**: Tailwind CSS (Linear & Notion-inspired clean developer aesthetic)
- **State Management**: Zustand & React Context API
- **HTTP Client**: Axios with automatic JWT bearer interceptors
- **Icons**: Lucide React
- **Voice / Audio**: Web Audio API `AudioContext` & Web Speech API

### Backend
- **Runtime**: Node.js (ES Modules)
- **Framework**: Express.js
- **Real-Time Signaling**: Socket.IO
- **Database**: MongoDB with Mongoose ODM (with in-memory fallback store)
- **Authentication**: JSON Web Tokens (`jsonwebtoken`) & `bcryptjs`
- **Security**: `helmet`, `cors`, and `express-rate-limit`
- **File Handling**: `multer` & `pdf-parse`

### AI & Speech Engines
- **LLM Reasoning**: Google Gemini API (`@google/generative-ai`) and Groq (`llama-3.3-70b-versatile`)
- **Speech-to-Text**: Deepgram Live STT / Web Speech API
- **Text-to-Speech**: Web Audio API gapless streaming player / Deepgram Aura

---

## 📂 Architecture & Directory Structure

```text
HireYou/
├── client/                      # React 18 + Vite Frontend
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/          # Navbar, Button, Input, ProtectedRoute
│   │   │   ├── AudioStreamStudio.jsx # Real-time voice interview studio
│   │   │   └── ReportDashboard.jsx   # Recruiter scorecard & transcript viewer
│   │   ├── context/
│   │   │   └── AuthContext.jsx  # Global authentication state provider
│   │   ├── hooks/
│   │   │   ├── useAudioPlayer.js# Gapless Web Audio API queue player
│   │   │   └── useAudioStream.js# Microphone capture & WebM/Opus streaming
│   │   ├── pages/
│   │   │   ├── auth/            # Login, Register, ForgotPassword, ResetPassword
│   │   │   ├── Dashboard.jsx    # Candidate performance hub
│   │   │   ├── Profile.jsx      # Candidate skills & target role settings
│   │   │   ├── InterviewStudioPage.jsx # AI Interview workspace
│   │   │   └── ScorecardPage.jsx       # Scorecard view
│   │   ├── services/
│   │   │   ├── api.js           # Axios instance with auth interceptor
│   │   │   ├── authService.js   # User auth & profile APIs
│   │   │   └── socket.js        # Socket.io client singleton
│   │   ├── store/
│   │   │   └── useAppStore.js   # Real-time state store
│   │   ├── App.jsx              # React Router setup
│   │   ├── main.jsx             # Entry point
│   │   └── index.css            # Tailwind CSS styling
│   ├── .env.example
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
│
├── server/                      # Node.js + Express.js Backend
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js            # MongoDB connection with dev fallback
│   │   ├── controllers/
│   │   │   ├── authController.js# Registration, login, profile, password reset
│   │   │   └── reportController.js # Interview scorecards & candidate history
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js# JWT verification & route protection
│   │   │   └── errorMiddleware.js# Centralized error handler
│   │   ├── models/
│   │   │   ├── User.js          # User schema with bcrypt hooks
│   │   │   ├── Session.js       # Live interview & evaluation report schema
│   │   │   ├── Interview.js     # Interview question template schema
│   │   │   └── Candidate.js     # Candidate profile schema
│   │   ├── routes/
│   │   │   ├── authRoutes.js    # /api/auth endpoints
│   │   │   └── reportRoutes.js  # /api/interviews endpoints
│   │   ├── services/
│   │   │   ├── audioStreamHandler.js # Audio buffer manager
│   │   │   ├── evaluationService.js  # LLM-as-a-Judge grading engine
│   │   │   ├── llmService.js    # Conversational interviewer inference
│   │   │   ├── sessionStore.js  # In-memory session fallback store
│   │   │   ├── sttService.js    # Speech-to-text pipeline
│   │   │   ├── ttsService.js    # Text-to-speech pipeline
│   │   │   └── userStore.js     # In-memory user store fallback
│   │   ├── sockets/
│   │   │   ├── index.js         # Socket.io event registry
│   │   │   └── interviewHandler.js # Turn-taking state machine & VAD
│   │   ├── utils/
│   │   │   └── jwt.js           # Token signing and validation
│   │   └── index.js             # Express server entry point
│   ├── .env.example
│   └── package.json
│
├── .gitignore
├── package.json                 # Monorepo root scripts
└── README.md
```

---

## ⚡ Quick Start Guide

### 1. Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher
- Optional: MongoDB running locally or MongoDB Atlas connection URI.

### 2. Environment Configuration

#### Backend (`server/.env`):
```env
PORT=5001
MONGODB_URI=mongodb://localhost:27017/hireyou
CLIENT_URL=http://localhost:5173
NODE_ENV=development

# JWT Authentication
JWT_SECRET=hireyou_super_secret_jwt_key_2026_production
JWT_EXPIRES_IN=7d

# Google Gemini API (Free tier from aistudio.google.com)
GEMINI_API_KEY=your_gemini_api_key_here

# Groq / Deepgram (Optional low-latency streaming)
GROQ_API_KEY=your_groq_api_key_here
DEEPGRAM_API_KEY=your_deepgram_api_key_here
```

#### Frontend (`client/.env`):
```env
VITE_SERVER_URL=http://localhost:5001
VITE_API_URL=http://localhost:5001/api
```

---

### 3. Install Dependencies & Run

From the root project directory:

```bash
# Run both Server & Client concurrently:
npm run dev

# Or run individually:
# Start Express & Socket.io server on http://localhost:5001
npm run dev:server

# Start Vite React frontend on http://localhost:5173
npm run dev:client
```

---

## 🔐 API Reference

### Authentication Endpoints (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Create new candidate account |
| `POST` | `/api/auth/login` | Public | Authenticate user & return JWT |
| `GET` | `/api/auth/me` | Protected | Get authenticated profile data |
| `PUT` | `/api/auth/profile` | Protected | Update role, seniority, and skill tags |
| `POST` | `/api/auth/forgot-password` | Public | Generate cryptographic password reset token |
| `POST` | `/api/auth/reset-password/:token`| Public | Reset password using valid token |

### Evaluation & Scorecard Endpoints (`/api`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Service health & uptime status |
| `GET` | `/api/interviews/:sessionId/report` | Public | Retrieve complete scorecard & transcript |
| `GET` | `/api/candidates/:candidateId/report` | Public | Historical candidate interviews & progress |
| `POST` | `/api/interviews/:sessionId/evaluate` | Public | Trigger manual LLM evaluation |

---

## 🛡️ Security & Reliability

1. **Helmet & Rate Limiting**: Protection against brute-force attacks and standard web vulnerabilities.
2. **Strict LLM Guardrails**: User prompts and candidate transcripts are treated as untrusted inputs to prevent prompt injection.
3. **Resilient Local Persistence**: Transparent in-memory fallback keeps all auth, interview, and report operations functional even when MongoDB is offline.
4. **Verbatim Evidence Citation**: The AI evaluation engine requires rationale evidence quotes matching exact candidate dialogue.

---

## 📄 License
MIT License. Built for HireYou AI Interview Preparation Platform.
