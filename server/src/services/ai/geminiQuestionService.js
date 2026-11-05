import { GoogleGenerativeAI } from '@google/generative-ai';

/**
 * GeminiQuestionService
 * Generates tailored, high-signal interview questions based on the candidate's exact configuration.
 */
export class GeminiQuestionService {
  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY;
    this.client =
      this.apiKey && !this.apiKey.includes('your_gemini_api_key')
        ? new GoogleGenerativeAI(this.apiKey)
        : null;
    this.modelName = 'gemini-1.5-flash';
  }

  /**
   * Generates a sequenced set of interview questions
   */
  async generateInterviewQuestions({
    role = 'Senior Full-Stack Engineer',
    interviewType = 'technical',
    experienceLevel = 'mid',
    difficulty = 'medium',
    questionCount = 5,
    topics = [],
    resumeData = null,
    jdData = null,
  }) {
    if (!this.client) {
      console.warn('[GeminiQuestionService] GEMINI_API_KEY is not configured. Generating intelligent fallback question set.');
      return this._generateFallbackQuestions({
        role,
        interviewType,
        experienceLevel,
        difficulty,
        questionCount,
        topics,
        resumeData,
      });
    }

    const systemInstruction = `You are an elite, highly professional Technical and HR Interview Architect at HireYou.
Generate a structured sequence of ${questionCount} interview questions for the role of "${role}" at "${experienceLevel}" seniority level.
Interview Category: ${interviewType.toUpperCase()}
Target Difficulty: ${difficulty.toUpperCase()}
Selected Core Topics: ${topics.join(', ') || 'Core Engineering & System Fundamentals'}

CRITICAL RULES:
1. Questions must be concrete, realistic, and evaluate deep conceptual understanding—never ask trivial trivia questions.
2. For "technical" interviews, test architecture, data flow, edge cases, trade-offs, and state management.
3. For "hr" interviews, ask situational/behavioral questions evaluated on the STAR framework (conflict resolution, ownership, cross-functional collaboration).
4. For "mixed", balance system architecture and behavioral questions.
5. If resume data is provided, reference actual projects or tools from the resume.
6. Provide "expectedKeyPoints" for each question so the evaluator can assess technical completeness.

REQUIRED JSON OUTPUT SCHEMA:
{
  "questions": [
    {
      "questionNumber": 1,
      "questionText": "<Crisp, professional interview question>",
      "topic": "<e.g. Asynchronous Concurrency | Behavioral Leadership | Database Indexing>",
      "difficulty": "<easy | medium | hard>",
      "expectedKeyPoints": ["<key concept 1>", "<key concept 2>", "<key concept 3>"],
      "contextSource": "<resume | job_description | topic | general>"
    }
  ]
}`;

    const contextPayload = {
      resumeHighlights: resumeData ? { skills: resumeData.parsedData?.skills, projects: resumeData.parsedData?.projects } : null,
      jdHighlights: jdData ? { requirements: jdData.technicalRequirements, missingSkills: jdData.resumeComparison?.missingSkills } : null,
    };

    try {
      const model = this.client.getGenerativeModel({
        model: this.modelName,
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.3,
        },
      });

      const prompt = `${systemInstruction}\n\nContext Inputs:\n${JSON.stringify(contextPayload, null, 2)}`;
      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const parsed = JSON.parse(text);

      if (Array.isArray(parsed.questions) && parsed.questions.length > 0) {
        return parsed.questions.map((q, idx) => ({
          questionNumber: idx + 1,
          questionText: q.questionText,
          topic: q.topic || 'Engineering Fundamentals',
          difficulty: ['easy', 'medium', 'hard'].includes(q.difficulty?.toLowerCase()) ? q.difficulty.toLowerCase() : difficulty.toLowerCase(),
          expectedKeyPoints: Array.isArray(q.expectedKeyPoints) ? q.expectedKeyPoints : [],
          contextSource: q.contextSource || 'general',
        }));
      }

      return this._generateFallbackQuestions({ role, interviewType, experienceLevel, difficulty, questionCount, topics, resumeData });
    } catch (error) {
      console.error('[GeminiQuestionService Error]', error.message);
      return this._generateFallbackQuestions({ role, interviewType, experienceLevel, difficulty, questionCount, topics, resumeData });
    }
  }

  _generateFallbackQuestions({ role, interviewType, experienceLevel, difficulty, questionCount, topics = [], resumeData }) {
    const baseTechnicalPool = [
      {
        questionText: `In modern full-stack web architectures, how do you handle state synchronization and connection loss between client instances and the backend during real-time streaming?`,
        topic: 'Real-Time Concurrency & WebSockets',
        difficulty: 'medium',
        expectedKeyPoints: ['Heartbeat / ping-pong mechanisms', 'Client reconnection backoff', 'Message queuing or idempotency keys'],
        contextSource: 'general',
      },
      {
        questionText: `Walk me through how you optimize database performance in MongoDB or PostgreSQL when query volume spikes. How do you decide between indexing, read replicas, and caching?`,
        topic: 'Database Performance & Indexing',
        difficulty: 'medium',
        expectedKeyPoints: ['Compound indexes and query execution plans (explain)', 'Read replicas for query offloading', 'Cache-aside pattern with TTL and invalidation'],
        contextSource: 'topic',
      },
      {
        questionText: `How does the Node.js event loop schedule asynchronous I/O versus microtasks (Promises)? What can cause the event loop to lag and how do you diagnose it in production?`,
        topic: 'Node.js Internals & Asynchronous Execution',
        difficulty: 'hard',
        expectedKeyPoints: ['Phases of event loop: timers, poll, check (setImmediate)', 'process.nextTick and microtask queue starvation', 'Profiling with async_hooks or Clinic.js'],
        contextSource: 'general',
      },
      {
        questionText: `In React 18, explain the difference between client-side state management (e.g. Context vs. Zustand) and server state caching. How do you prevent unnecessary re-renders in heavy dashboards?`,
        topic: 'React State Architecture',
        difficulty: 'medium',
        expectedKeyPoints: ['Selective selector subscriptions in Zustand', 'React.memo and useMemo trade-offs', 'Decoupling streaming updates from static layouts'],
        contextSource: 'topic',
      },
      {
        questionText: `Describe a scenario where you had to secure a publicly exposed REST and WebSocket API against brute-force attacks, DDoS, and prompt injection or unauthorized access.`,
        topic: 'API Security & Guardrails',
        difficulty: 'hard',
        expectedKeyPoints: ['Token expiration & rotation', 'IP and token based rate limiting (sliding window)', 'Input validation and sanitizing untrusted LLM prompts'],
        contextSource: 'general',
      },
    ];

    const baseHrPool = [
      {
        questionText: `Tell me about a time when you strongly disagreed with a technical design decision made by a teammate or tech lead. How did you handle the situation and what was the outcome?`,
        topic: 'Technical Conflict & Communication',
        difficulty: 'medium',
        expectedKeyPoints: ['Objective data-driven arguments over ego', 'Listening to trade-offs', 'Commitment to team consensus (disagree and commit)'],
        contextSource: 'general',
      },
      {
        questionText: `Can you describe a challenging bug or critical production incident you resolved under tight time constraints? Walk me through your diagnostic process and post-mortem.`,
        topic: 'Problem Solving & Incident Management',
        difficulty: 'medium',
        expectedKeyPoints: ['Systematic triage and log isolation', 'Mitigation before root cause fixing', 'Blameless post-mortem and permanent prevention'],
        contextSource: 'general',
      },
      {
        questionText: `How do you prioritize competing deadlines when product requirements change midway through an active sprint?`,
        topic: 'Adaptability & Prioritization',
        difficulty: 'easy',
        expectedKeyPoints: ['Impact vs effort assessment', 'Clear stakeholder communication', 'Scope renegotiation without sacrificing quality'],
        contextSource: 'general',
      },
    ];

    let selectedPool = baseTechnicalPool;
    if (interviewType === 'hr') selectedPool = baseHrPool;
    else if (interviewType === 'mixed') selectedPool = [baseTechnicalPool[0], baseHrPool[0], baseTechnicalPool[1], baseHrPool[1], baseTechnicalPool[2]];

    const result = [];
    for (let i = 0; i < questionCount; i++) {
      const template = selectedPool[i % selectedPool.length];
      result.push({
        questionNumber: i + 1,
        questionText: template.questionText,
        topic: template.topic,
        difficulty: template.difficulty,
        expectedKeyPoints: template.expectedKeyPoints,
        contextSource: template.contextSource,
      });
    }

    return result;
  }
}

export const geminiQuestionService = new GeminiQuestionService();
export default geminiQuestionService;
