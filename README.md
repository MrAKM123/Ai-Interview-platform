# HireYou — Real-Time AI Interview Preparation Platform

[![Live Demo](https://img.shields.io/badge/LIVE%20APPLICATION-Open%20HireYou-18181B?style=for-the-badge&logo=render&logoColor=white)](https://hireyou-ai-interview.onrender.com)
[![API Health](https://img.shields.io/badge/API%20STATUS-Health%20Check-15803D?style=for-the-badge)](https://hireyou-ai-interview.onrender.com/api/health)

> A full-stack MERN & Generative AI platform built to help candidates prepare for technical and behavioral interviews through real-time voice or text mock interviews, resume diagnostics, job description matching, and recruiter-grade scorecards.

> [!IMPORTANT]
> ### 🌐 Live Demo: [https://hireyou-ai-interview.onrender.com](https://hireyou-ai-interview.onrender.com)
> - **Health Check:** [https://hireyou-ai-interview.onrender.com/api/health](https://hireyou-ai-interview.onrender.com/api/health)
> - **Demo Account:** `aarav.sharma@hireyou.dev` / `Password123!` *(or click **Fill demo credentials** on the login page)*
> - *Hosted on Render's free tier — the first load after 15 minutes of inactivity takes ~30–50s to wake up.*

---

## 📸 Screenshots

<table>
  <tr>
    <td align="center" width="50%">
      <img src="screenshots/dashboard.png" alt="HireYou Dashboard Overview" width="100%" />
      <br />
      <sub><strong>Dashboard Overview</strong></sub>
    </td>
    <td align="center" width="50%">
      <img src="screenshots/live-room.png" alt="HireYou Live Interview Room" width="100%" />
      <br />
      <sub><strong>Live Interview Room (Audio & Text)</strong></sub>
    </td>
  </tr>
</table>

<details>
<summary>View more screenshots (Interview Setup, Resume Review & Scorecard)</summary>
<br />
<table>
  <tr>
    <td align="center" width="33%">
      <img src="screenshots/interview-setup.png" alt="HireYou Interview Setup" width="100%" />
      <br />
      <sub><strong>Interview Setup</strong></sub>
    </td>
    <td align="center" width="33%">
      <img src="screenshots/resume-review.png" alt="HireYou Resume Review" width="100%" />
      <br />
      <sub><strong>Resume Review</strong></sub>
    </td>
    <td align="center" width="33%">
      <img src="screenshots/scorecard.png" alt="HireYou Performance Scorecard" width="100%" />
      <br />
      <sub><strong>Performance Scorecard</strong></sub>
    </td>
  </tr>
</table>
</details>

---

## 🌟 Key Capabilities

- **Audio Mock & Text Mock Modes**: Choose hands-free voice interviews (questions read aloud, microphone starts automatically after each question, answers auto-submit after a 2-second pause) or silent written text interviews.
- **Requirement-Matched Interview Setup**: Customize role, interview format (`technical`, `hr`, `mixed`, `resume`, `job_description`), seniority tier, difficulty, duration, question count, and focus topics.
- **Resume Review & Skill Extraction**: Upload a PDF resume (`pdf-parse`) to extract skills, projects, and work history, and generate tailored practice questions.
- **Job Description Match & Gap Audit**: Compare a target job posting against your uploaded resume or profile skills to highlight overlaps and missing competencies.
- **Synchronized Recruiter Scorecard**: Overall score (`0–100`), hiring verdict, skill competency breakdown, personalized study plan, and clickable verbatim evidence quotes linked directly to the transcript.
- **Full Authentication System**: JWT authentication, bcrypt password hashing, profile & skills calibration, and forgot/reset password flow.
- **Zero-Key Fallback & Resilient Persistence**: Runs with Google Gemini / Groq / Deepgram when API keys are set, and seamlessly falls back to browser Web Speech API + deterministic local evaluation and in-memory persistence if offline.

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: React 18 + Vite
- **Routing**: React Router DOM v7
- **Styling**: Tailwind CSS (warm editorial daylight workspace)
- **Charts & Icons**: Recharts, Lucide React
- **State & Networking**: Zustand, React Context API, Axios (JWT interceptors), Socket.IO Client
- **Voice & Audio**: Web Audio API (`AudioContext`, RMS VAD level meter), Web Speech API (`SpeechRecognition` & `SpeechSynthesis`)

### Backend
- **Runtime**: Node.js (ES Modules)
- **Framework**: Express.js (also serves built `client/dist` in single-service production)
- **Real-Time Signaling**: Socket.IO
- **Database**: MongoDB with Mongoose ODM (with automatic in-memory fallback)
- **Security**: `helmet`, `cors`, `express-rate-limit`, `jsonwebtoken`, `bcryptjs`
- **File Handling**: `multer`, `pdf-parse`

### AI & Speech Services
- **LLM**: Google Gemini (`@google/generative-ai`) & Groq (`llama-3.3-70b-versatile`)
- **Speech**: Deepgram Live STT / Aura TTS & browser Web Speech API

---

## 📂 Project Structure

```text
Ai-Interview-platform/
├── client/                              # React + Vite Frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/                  # AppShell, BrandMark, Button, Footer, Input, ProtectedRoute
│   │   │   ├── AudioStreamStudio.jsx    # Live voice/text interview room
│   │   │   └── ReportDashboard.jsx      # Scorecard & synchronized transcript
│   │   ├── context/AuthContext.jsx      # Authentication provider
│   │   ├── hooks/
│   │   │   ├── useAudioPlayer.js        # Web Audio API gapless player
│   │   │   └── useAudioStream.js        # Mic capture, RMS level meter & streaming
│   │   ├── pages/
│   │   │   ├── auth/                    # Login, Register, ForgotPassword, ResetPassword
│   │   │   ├── Dashboard.jsx            # Overview & analytics
│   │   │   ├── ResumeAnalysisPage.jsx   # PDF resume analysis
│   │   │   ├── JobDescriptionAnalysisPage.jsx # JD readiness audit
│   │   │   ├── InterviewSetupPage.jsx   # Audio/Text mock & question setup
│   │   │   ├── InterviewStudioPage.jsx  # Live room container
│   │   │   ├── ScorecardPage.jsx        # Scorecard view
│   │   │   └── Profile.jsx              # Role, level & skills settings
│   │   ├── services/                    # api.js, authService.js, jdService.js, resumeService.js, socket.js
│   │   └── store/useAppStore.js         # Zustand real-time state
│   └── package.json
├── server/                              # Node.js + Express + Socket.IO Backend
│   ├── src/
│   │   ├── config/db.js                 # MongoDB connection with fallback
│   │   ├── controllers/                 # auth, interviewConfig, jd, report, resume
│   │   ├── middleware/                  # authMiddleware, errorMiddleware, uploadMiddleware
│   │   ├── models/                      # User, Session, Interview, Resume, JobDescription, Candidate, Organization
│   │   ├── routes/                      # REST API route definitions
│   │   ├── services/                    # AI services, STT/TTS, evaluation, stores
│   │   ├── sockets/                     # Socket.IO handlers & turn-taking state machine
│   │   └── index.js                     # Express + Socket.IO entry point
│   └── package.json
├── screenshots/                         # Application screenshots
├── render.yaml                          # Render Blueprint deploy configuration
├── railway.json                         # Railway deploy configuration
└── package.json                         # Monorepo dev, build & start scripts
```

---

## ⚡ Local Development

### 1. Prerequisites
- **Node.js** v20.0.0+
- **npm** v9.0.0+
- Optional: MongoDB running locally (`mongodb://localhost:27017/hireyou`) or MongoDB Atlas URI

### 2. Environment Variables

**`server/.env`**
```env
PORT=5001
MONGODB_URI=mongodb://localhost:27017/hireyou
CLIENT_URL=http://localhost:5173
NODE_ENV=development

JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=7d

# Optional AI & Speech keys
GEMINI_API_KEY=
GROQ_API_KEY=
DEEPGRAM_API_KEY=
```

**`client/.env`**
```env
VITE_SERVER_URL=http://localhost:5001
VITE_API_URL=http://localhost:5001/api
```

### 3. Install & Run
```bash
npm run install:all
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5001`

### 4. Production Build & Start
```bash
npm run build
npm start
```

---

## 👤 Author & Contact

**Akash Kumar Maurya**
- **LinkedIn:** https://www.linkedin.com/in/akash-maurya-ba13362a7
- **GitHub:** https://github.com/MrAKM123
- **Email:** akashmaurya2905@gmail.com

---

## 📄 License & Copyright

© 2026 **Akash Kumar Maurya**. All rights reserved.  
MIT License.
