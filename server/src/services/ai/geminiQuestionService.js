import { GoogleGenerativeAI } from '@google/generative-ai';

const TOPIC_QUESTION_BANK = [
  {
    keywords: ['websocket', 'real-time', 'realtime', 'socket', 'streaming'],
    easy: {
      questionText: 'How does a WebSocket connection differ from standard HTTP request-response polling, and when would you choose one over the other?',
      expectedKeyPoints: ['Persistent full-duplex TCP connection', 'Lower per-message header overhead', 'Server push without client polling'],
    },
    medium: {
      questionText: 'In real-time web applications, how do you handle dropped WebSocket connections, missed messages, and state resynchronization on reconnect?',
      expectedKeyPoints: ['Heartbeat / ping-pong health checks', 'Exponential backoff reconnection', 'Sequence numbers or idempotency keys'],
    },
    hard: {
      questionText: 'How would you scale a stateful WebSocket server horizontally across multiple nodes while handling backpressure from slow consumers?',
      expectedKeyPoints: ['Pub/Sub broker (Redis/Kafka) for cross-node fanout', 'Sticky sessions or stateless edge routing', 'Per-client send buffer bounds & drop/coalesce policy'],
    },
    topic: 'Real-Time WebSockets',
  },
  {
    keywords: ['database', 'mongodb', 'postgres', 'sql', 'nosql', 'indexing', 'query'],
    easy: {
      questionText: 'What is a database index, how does it speed up reads, and what trade-off does it introduce for write-heavy workloads?',
      expectedKeyPoints: ['B-tree / lookup structure avoiding full table scans', 'Write amplification on INSERT/UPDATE/DELETE', 'Additional storage/memory overhead'],
    },
    medium: {
      questionText: 'When query latency spikes in MongoDB or PostgreSQL, how do you diagnose slow queries and decide between compound indexing, read replicas, and caching?',
      expectedKeyPoints: ['Query execution plan (EXPLAIN / explain())', 'Left-most prefix rule in compound indexes', 'Read replicas for read scaling vs cache invalidation'],
    },
    hard: {
      questionText: 'How do you design zero-downtime schema migrations and sharding keys for a multi-tenant database handling high write concurrency?',
      expectedKeyPoints: ['Expand-and-contract migration pattern', 'High-cardinality shard key avoiding hot partitions', 'Lock avoidance / online index builds'],
    },
    topic: 'Database Performance & Indexing',
  },
  {
    keywords: ['node', 'event loop', 'express', 'backend', 'async'],
    easy: {
      questionText: 'How does Node.js handle concurrent I/O on a single JavaScript thread without blocking incoming requests?',
      expectedKeyPoints: ['Non-blocking async I/O via libuv', 'Callback/Promise continuation scheduling', 'Avoiding synchronous CPU work on the main thread'],
    },
    medium: {
      questionText: 'Explain how the Node.js event loop schedules I/O callbacks versus Promises and microtasks. How do you detect and fix event loop lag?',
      expectedKeyPoints: ['Event loop phases (timers, poll, check)', 'Microtask queue draining between phases', 'Measuring event loop delay & offloading CPU tasks'],
    },
    hard: {
      questionText: 'Under heavy load in a Node.js service, how do you prevent memory leaks, handle stream backpressure, and coordinate graceful shutdowns?',
      expectedKeyPoints: ['Stream pipe / drain backpressure signals', 'Heap snapshots & bounded caches', 'Draining in-flight HTTP/WS connections on SIGTERM'],
    },
    topic: 'Node.js Event Loop & Concurrency',
  },
  {
    keywords: ['react', 'frontend', 'state', 'ui', 'performance', 'component'],
    easy: {
      questionText: 'What triggers a React component to re-render, and how do you structure state so updates stay predictable?',
      expectedKeyPoints: ['State/props/context changes', 'Lifting state appropriately', 'Immutable state updates'],
    },
    medium: {
      questionText: 'In React, how do you choose between Context, Zustand/Redux, and server-state caching, and how do you avoid unnecessary re-renders on large views?',
      expectedKeyPoints: ['Selector subscriptions vs broad context invalidation', 'Memoization trade-offs (React.memo, useMemo)', 'Isolating fast-changing streaming state'],
    },
    hard: {
      questionText: 'How would you optimize a React interface rendering high-frequency streaming updates or large virtualized lists while keeping interactions responsive?',
      expectedKeyPoints: ['Windowing / virtualization', 'Batching updates / startTransition', 'Avoiding main-thread layout thrashing'],
    },
    topic: 'React State & Performance',
  },
  {
    keywords: ['security', 'auth', 'jwt', 'oauth', 'cors', 'csrf', 'xss'],
    easy: {
      questionText: 'How does JWT authentication work end-to-end, and why should secrets and passwords never be stored or logged in plaintext?',
      expectedKeyPoints: ['Header.Payload.Signature verification', 'Password hashing with salt (bcrypt/argon2)', 'Token expiration & HTTPS transport'],
    },
    medium: {
      questionText: 'How do you protect a REST and WebSocket API against brute-force attacks, XSS, CSRF, and broken object-level authorization?',
      expectedKeyPoints: ['Sliding-window rate limiting', 'Ownership checks on every resource endpoint', 'HttpOnly/SameSite cookies or strict CSP'],
    },
    hard: {
      questionText: 'How do you design short-lived access tokens with refresh token rotation, immediate revocation, and prompt-injection guardrails for AI endpoints?',
      expectedKeyPoints: ['Refresh token family reuse detection', 'Token blocklist or versioned claims', 'Separating untrusted user text from system instructions'],
    },
    topic: 'API Security & Auth',
  },
  {
    keywords: ['redis', 'cache', 'caching', 'memcached', 'ttl'],
    easy: {
      questionText: 'What is the cache-aside pattern, and what happens during a cache miss versus a cache hit?',
      expectedKeyPoints: ['Check cache first, fall back to DB on miss', 'Populate cache with TTL', 'Reduced database load'],
    },
    medium: {
      questionText: 'How do you handle cache invalidation, thundering herds (cache stampede), and stale reads when using Redis in front of a database?',
      expectedKeyPoints: ['Explicit invalidation + bounded TTL', 'Request coalescing / singleflight / jittered TTL', 'Consistency trade-offs'],
    },
    hard: {
      questionText: 'Compare Redis eviction policies, cluster failover behavior, and distributed locking caveats (like Redlock) under network partitions.',
      expectedKeyPoints: ['LRU/LFU eviction under memory pressure', 'Replication lag and split-brain risks', 'Fencing tokens for correctness'],
    },
    topic: 'Distributed Caching (Redis)',
  },
  {
    keywords: ['architecture', 'system design', 'microservice', 'scale', 'distributed', 'resiliency'],
    easy: {
      questionText: 'What are the main trade-offs between starting with a modular monolith versus splitting immediately into microservices?',
      expectedKeyPoints: ['Operational & network complexity vs deployment independence', 'Debugging and transaction boundaries', 'Team & scale thresholds'],
    },
    medium: {
      questionText: 'How do you design resilient service-to-service communication using timeouts, retries with jitter, circuit breakers, and idempotency keys?',
      expectedKeyPoints: ['Preventing retry storms with exponential backoff + jitter', 'Circuit breaker open/half-open states', 'Idempotent writes for safe retries'],
    },
    hard: {
      questionText: 'Design a low-latency, fault-tolerant pipeline that handles burst traffic, partial downstream outages, and end-to-end observability across services.',
      expectedKeyPoints: ['Queue-based load leveling / dead-letter queues', 'Graceful degradation & bulkheads', 'Distributed tracing with correlation IDs'],
    },
    topic: 'System Architecture & Resiliency',
  },
  {
    keywords: ['docker', 'kubernetes', 'k8s', 'ci/cd', 'devops', 'cloud', 'aws', 'deploy'],
    easy: {
      questionText: 'What is the difference between a container image and a running container, and why are multi-stage Docker builds useful?',
      expectedKeyPoints: ['Immutable layered image vs isolated runtime process', 'Smaller final image size & reduced attack surface', 'Reproducible environments'],
    },
    medium: {
      questionText: 'How do liveness and readiness probes, resource limits, and rolling deployments keep a Kubernetes service available during traffic spikes or bad deploys?',
      expectedKeyPoints: ['Readiness removes unready pods from Service endpoints', 'Liveness restarts deadlocked containers', 'Rolling update maxUnavailable / maxSurge'],
    },
    hard: {
      questionText: 'Walk through designing a zero-downtime CI/CD pipeline with canary rollouts, automated rollback metrics, and secret rotation across environments.',
      expectedKeyPoints: ['Progressive traffic shifting & error-budget gates', 'Automated rollback triggers', 'Runtime secret injection without baking into images'],
    },
    topic: 'Containers & Cloud Deployment',
  },
  {
    keywords: ['typescript', 'javascript', 'js', 'ts', 'types'],
    easy: {
      questionText: 'What problems does TypeScript solve over plain JavaScript, and what is the difference between `unknown` and `any`?',
      expectedKeyPoints: ['Compile-time type checking & refactoring safety', '`unknown` enforces type narrowing before use', '`any` disables type checking'],
    },
    medium: {
      questionText: 'How do you use discriminated unions, generics, and runtime schema validation so API boundaries remain type-safe end-to-end?',
      expectedKeyPoints: ['Exhaustive narrowing with discriminated unions', 'TypeScript types erased at runtime', 'Runtime parsing/validation at trust boundaries'],
    },
    hard: {
      questionText: 'How would you structure shared domain contracts and strict type-level invariants across a monorepo without slowing down builds or developer ergonomics?',
      expectedKeyPoints: ['Project references / incremental builds', 'Branded types for domain IDs', 'Zero-cost boundary validation'],
    },
    topic: 'TypeScript & Language Depth',
  },
];

const HR_QUESTION_POOL = [
  {
    difficulty: 'easy',
    topic: 'Ownership & Collaboration',
    questionText: 'Tell me about a project or feature you owned end-to-end. What went smoothly, and what would you do differently next time?',
    expectedKeyPoints: ['Clear personal ownership (I vs we)', 'Concrete milestones & outcome', 'Honest reflection and takeaway'],
  },
  {
    difficulty: 'easy',
    topic: 'Adaptability & Prioritization',
    questionText: 'How do you prioritize competing tasks when requirements or deadlines shift midway through a sprint?',
    expectedKeyPoints: ['Impact vs effort assessment', 'Proactive stakeholder communication', 'Scope trade-offs without silent compromises'],
  },
  {
    difficulty: 'medium',
    topic: 'Technical Conflict & Communication',
    questionText: 'Describe a time you disagreed with a teammate or manager on a technical approach. How did you work through it?',
    expectedKeyPoints: ['Evidence and trade-offs over opinion', 'Active listening to the other side', 'Alignment and commitment after decision'],
  },
  {
    difficulty: 'medium',
    topic: 'Incident Response & Problem Solving',
    questionText: 'Walk me through a tricky production bug or outage you helped resolve under time pressure. What changed afterward?',
    expectedKeyPoints: ['Structured triage and mitigation first', 'Clear communication during incident', 'Blameless post-mortem & preventive fix'],
  },
  {
    difficulty: 'hard',
    topic: 'Leadership & Ambiguity',
    questionText: 'Tell me about a time you had to drive alignment across teams on an ambiguous problem with no clear spec or obvious right answer.',
    expectedKeyPoints: ['Framing constraints & success criteria', 'Bringing stakeholders together with options', 'Measurable impact and follow-through'],
  },
  {
    difficulty: 'hard',
    topic: 'Mentorship & Engineering Standards',
    questionText: 'Give an example of how you raised code quality, reliability, or engineering velocity across your team beyond your own individual tickets.',
    expectedKeyPoints: ['Systemic leverage (tooling, docs, reviews)', 'Bringing teammates along constructively', 'Quantifiable before/after improvement'],
  },
];

/**
 * GeminiQuestionService
 * Generates tailored interview questions grounded in exact user configuration.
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
   * Generates a sequenced set of interview questions matching all user constraints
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
      console.warn('[GeminiQuestionService] GEMINI_API_KEY is not configured. Generating requirement-matched question set.');
      return this._generateFallbackQuestions({
        role,
        interviewType,
        experienceLevel,
        difficulty,
        questionCount,
        topics,
        resumeData,
        jdData,
      });
    }

    const systemInstruction = `You are a Principal Technical and Behavioral Interview Architect at HireYou.
Generate a structured sequence of EXACTLY ${questionCount} interview questions for the role of "${role}" at "${experienceLevel}" seniority level.
Interview Category: ${interviewType.toUpperCase()}
Target Difficulty: ${difficulty.toUpperCase()}
Selected Core Topics: ${topics.join(', ') || 'Core Engineering & System Fundamentals'}

CRITICAL RULES:
1. Questions must match the exact role ("${role}"), category ("${interviewType}"), difficulty ("${difficulty}"), and selected topics.
2. For "technical", focus on architecture, data flow, edge cases, trade-offs, and practical engineering.
3. For "hr", ask behavioral STAR-method questions (ownership, conflict, incidents, leadership).
4. For "mixed", balance technical and behavioral questions evenly.
5. For "resume", directly reference projects, roles, and skills from resumeHighlights.
6. For "job_description", directly target requirements and missingSkills from jdHighlights.
7. Provide "expectedKeyPoints" for every question.

REQUIRED JSON OUTPUT SCHEMA:
{
  "questions": [
    {
      "questionNumber": 1,
      "questionText": "<Crisp, professional interview question>",
      "topic": "<Topic matching user's selection>",
      "difficulty": "${difficulty}",
      "expectedKeyPoints": ["<key concept 1>", "<key concept 2>", "<key concept 3>"],
      "contextSource": "<resume | job_description | topic | general>"
    }
  ]
}`;

    const contextPayload = {
      resumeHighlights: resumeData
        ? {
            skills: resumeData.parsedData?.skills,
            projects: resumeData.parsedData?.projects,
            workHistory: resumeData.parsedData?.workHistory,
          }
        : null,
      jdHighlights: jdData
        ? {
            title: jdData.title,
            requirements: jdData.technicalRequirements,
            extractedSkills: jdData.extractedSkills,
            missingSkills: jdData.resumeComparison?.missingSkills,
          }
        : null,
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
        return parsed.questions.slice(0, questionCount).map((q, idx) => ({
          questionNumber: idx + 1,
          questionText: q.questionText,
          topic: q.topic || topics[idx % Math.max(topics.length, 1)] || 'Engineering Fundamentals',
          difficulty: ['easy', 'medium', 'hard'].includes(q.difficulty?.toLowerCase())
            ? q.difficulty.toLowerCase()
            : difficulty.toLowerCase(),
          expectedKeyPoints: Array.isArray(q.expectedKeyPoints) ? q.expectedKeyPoints : [],
          contextSource: q.contextSource || 'general',
        }));
      }

      return this._generateFallbackQuestions({
        role,
        interviewType,
        experienceLevel,
        difficulty,
        questionCount,
        topics,
        resumeData,
        jdData,
      });
    } catch (error) {
      console.error('[GeminiQuestionService Error]', error.message);
      return this._generateFallbackQuestions({
        role,
        interviewType,
        experienceLevel,
        difficulty,
        questionCount,
        topics,
        resumeData,
        jdData,
      });
    }
  }

  _buildTopicQuestion({ topicName, role, experienceLevel, difficulty }) {
    const lower = topicName.toLowerCase();
    const levelCue =
      experienceLevel === 'entry' || experienceLevel === 'junior'
        ? 'core fundamentals and practical usage'
        : experienceLevel === 'senior' || experienceLevel === 'lead'
        ? 'production trade-offs, failure modes, and scalability'
        : 'real-world design and debugging';

    const matchedBank = TOPIC_QUESTION_BANK.find((entry) =>
      entry.keywords.some((kw) => lower.includes(kw))
    );

    if (matchedBank) {
      const variant = matchedBank[difficulty] || matchedBank.medium;
      return {
        questionText: variant.questionText,
        topic: topicName,
        difficulty,
        expectedKeyPoints: variant.expectedKeyPoints,
        contextSource: 'topic',
      };
    }

    // Dynamic tailored synthesis for any custom topic entered by the user (e.g. Kafka, Python, GraphQL, Go)
    if (lower.includes('star') || lower.includes('behavioral') || lower.includes('leadership')) {
      return {
        questionText: `Focusing on ${topicName}, tell me about a high-stakes situation in your work as a ${role} where your decision had a direct impact on the team or delivery.`,
        topic: topicName,
        difficulty,
        expectedKeyPoints: ['Situation & constraints', 'Concrete actions you took', 'Measurable outcome & lesson learned'],
        contextSource: 'topic',
      };
    }

    const difficultyPrompt =
      difficulty === 'easy'
        ? `As a ${role}, explain the core concepts behind ${topicName} and walk through a straightforward scenario where you applied it.`
        : difficulty === 'hard'
        ? `As a ${experienceLevel}-level ${role}, how would you architect a high-throughput or fault-tolerant system using ${topicName}, and what edge cases or bottlenecks do you watch for?`
        : `In the context of a ${role} role, how do you apply ${topicName} in production? Walk through ${levelCue} and key trade-offs.`;

    return {
      questionText: difficultyPrompt,
      topic: topicName,
      difficulty,
      expectedKeyPoints: [
        `Clear mental model of ${topicName}`,
        `Practical trade-offs for ${role}`,
        difficulty === 'hard' ? 'Failure handling & scale limits' : 'Real-world example & debugging approach',
      ],
      contextSource: 'topic',
    };
  }

  _generateFallbackQuestions({
    role = 'Senior Full-Stack Engineer',
    interviewType = 'technical',
    experienceLevel = 'mid',
    difficulty = 'medium',
    questionCount = 5,
    topics = [],
    resumeData = null,
    jdData = null,
  }) {
    const cleanDifficulty = ['easy', 'medium', 'hard'].includes(String(difficulty).toLowerCase())
      ? String(difficulty).toLowerCase()
      : 'medium';

    const cleanTopics = (Array.isArray(topics) ? topics : [])
      .map((t) => String(t).trim())
      .filter(Boolean);

    const technicalQueue = [];
    const seenTexts = new Set();

    const pushUnique = (item) => {
      if (!item?.questionText || seenTexts.has(item.questionText)) return;
      seenTexts.add(item.questionText);
      technicalQueue.push({
        questionText: item.questionText,
        topic: item.topic || 'Engineering Fundamentals',
        difficulty: item.difficulty || cleanDifficulty,
        expectedKeyPoints: Array.isArray(item.expectedKeyPoints) ? item.expectedKeyPoints : [],
        contextSource: item.contextSource || 'topic',
      });
    };

    // 1. Resume-grounded questions if interviewType === 'resume' (or resumeData provided)
    if (interviewType === 'resume' && resumeData) {
      const suggested = resumeData.analysis?.suggestedQuestions || [];
      suggested.forEach((q) =>
        pushUnique({
          questionText: q.question,
          topic: q.topic || 'Resume Project Deep-Dive',
          difficulty: cleanDifficulty,
          expectedKeyPoints: [
            q.relatedTo ? `Grounded in ${q.relatedTo}` : 'Concrete project architecture',
            'Trade-offs and bottlenecks encountered',
            'Measurable impact or testing strategy',
          ],
          contextSource: 'resume',
        })
      );

      const projects = resumeData.parsedData?.projects || [];
      projects.forEach((proj) => {
        const stack = proj.technologies?.slice(0, 4).join(', ') || 'your chosen stack';
        pushUnique({
          questionText: `On your "${proj.title}" project using ${stack}, what was the hardest technical constraint or failure mode you solved, and why did you choose that architecture?`,
          topic: `Project: ${proj.title}`,
          difficulty: cleanDifficulty,
          expectedKeyPoints: ['Problem context & constraints', `Why ${stack} fit the requirements`, 'What you would refine at 10x scale'],
          contextSource: 'resume',
        });
      });

      const skills = resumeData.parsedData?.skills || [];
      skills.forEach((skill) => {
        pushUnique({
          ...this._buildTopicQuestion({ topicName: skill, role, experienceLevel, difficulty: cleanDifficulty }),
          contextSource: 'resume',
        });
      });
    }

    // 2. Job-description-grounded questions if interviewType === 'job_description' (or jdData provided)
    if (interviewType === 'job_description' && jdData) {
      const tailored = jdData.resumeComparison?.tailoredQuestions || [];
      tailored.forEach((q) =>
        pushUnique({
          questionText: q.question,
          topic: q.topic || jdData.title || 'Job Requirement',
          difficulty: cleanDifficulty,
          expectedKeyPoints: [
            q.targetedRequirement ? `Addresses: ${q.targetedRequirement}` : 'Direct requirement alignment',
            'Production implementation details',
            'Edge cases & operational trade-offs',
          ],
          contextSource: 'job_description',
        })
      );

      const missing = jdData.resumeComparison?.missingSkills || [];
      missing.forEach((skill) => {
        pushUnique({
          ...this._buildTopicQuestion({ topicName: skill, role: jdData.title || role, experienceLevel, difficulty: cleanDifficulty }),
          contextSource: 'job_description',
        });
      });

      const reqs = jdData.technicalRequirements || [];
      reqs.forEach((reqText) => {
        pushUnique({
          questionText: `This ${jdData.title || role} posting emphasizes: "${reqText}". Walk through how you have implemented or would architect this in production.`,
          topic: 'Role Requirement',
          difficulty: cleanDifficulty,
          expectedKeyPoints: ['Direct experience or concrete architecture', 'Performance & reliability considerations', 'Trade-offs made'],
          contextSource: 'job_description',
        });
      });
    }

    // 3. Build questions directly for every user-selected topic
    cleanTopics.forEach((topicName) => {
      pushUnique(
        this._buildTopicQuestion({
          topicName,
          role,
          experienceLevel,
          difficulty: cleanDifficulty,
        })
      );
    });

    // 4. Fill remaining technical slots from bank prioritized by requested difficulty
    const orderedDifficulties =
      cleanDifficulty === 'easy'
        ? ['easy', 'medium', 'hard']
        : cleanDifficulty === 'hard'
        ? ['hard', 'medium', 'easy']
        : ['medium', 'hard', 'easy'];

    for (const diff of orderedDifficulties) {
      for (const entry of TOPIC_QUESTION_BANK) {
        const variant = entry[diff];
        if (variant) {
          pushUnique({
            questionText: variant.questionText,
            topic: entry.topic,
            difficulty: cleanDifficulty,
            expectedKeyPoints: variant.expectedKeyPoints,
            contextSource: 'general',
          });
        }
      }
    }

    // 5. Build HR / behavioral queue prioritized by difficulty
    const hrQueue = [...HR_QUESTION_POOL]
      .sort((a, b) => {
        const aMatch = a.difficulty === cleanDifficulty ? 0 : 1;
        const bMatch = b.difficulty === cleanDifficulty ? 0 : 1;
        return aMatch - bMatch;
      })
      .map((q) => ({
        questionText: q.questionText,
        topic: q.topic,
        difficulty: cleanDifficulty,
        expectedKeyPoints: q.expectedKeyPoints,
        contextSource: 'general',
      }));

    // In HR/Behavioral mode, frame any selected topics as behavioral STAR scenarios
    if (interviewType === 'hr' && cleanTopics.length > 0) {
      const topicHr = cleanTopics.map((topicName) => ({
        questionText: `Tell me about a real project involving ${topicName} where you had to navigate ambiguity, align teammates, or recover from a setback. What did you personally do and what was the result?`,
        topic: `Behavioral · ${topicName}`,
        difficulty: cleanDifficulty,
        expectedKeyPoints: [
          'Clear Situation & Task context',
          `Personal ownership and decisions around ${topicName}`,
          'Measurable Result & reflection',
        ],
        contextSource: 'topic',
      }));
      hrQueue.unshift(...topicHr);
    }

    // 6. Assemble exact questionCount respecting interviewType
    const finalQuestions = [];
    if (interviewType === 'hr') {
      for (let i = 0; i < questionCount; i++) {
        finalQuestions.push(hrQueue[i % hrQueue.length]);
      }
    } else if (interviewType === 'mixed') {
      let tIdx = 0;
      let hIdx = 0;
      for (let i = 0; i < questionCount; i++) {
        if (i % 2 === 0) {
          finalQuestions.push(technicalQueue[tIdx % technicalQueue.length]);
          tIdx += 1;
        } else {
          finalQuestions.push(hrQueue[hIdx % hrQueue.length]);
          hIdx += 1;
        }
      }
    } else {
      for (let i = 0; i < questionCount; i++) {
        finalQuestions.push(technicalQueue[i % technicalQueue.length]);
      }
    }

    return finalQuestions.map((q, idx) => ({
      questionNumber: idx + 1,
      questionText: q.questionText,
      topic: q.topic,
      difficulty: cleanDifficulty,
      expectedKeyPoints: q.expectedKeyPoints,
      contextSource: q.contextSource,
    }));
  }
}

export const geminiQuestionService = new GeminiQuestionService();
export default geminiQuestionService;
