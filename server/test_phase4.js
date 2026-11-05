import dotenv from 'dotenv';
dotenv.config();

import { llmService } from './src/services/llmService.js';
import { evaluationService } from './src/services/evaluationService.js';

async function testPhase4() {
  console.log('Testing Phase 4: Conversational Streaming & LLM-as-a-Judge Evaluation...');

  // 1. Test LLM Streaming
  console.log('\n1. Testing LLM Streaming...');
  let streamed = '';
  await llmService.streamInterviewResponse({
    conversationHistory: [
      { role: 'assistant', content: 'Can you explain how WebSockets differ from HTTP polling?' },
    ],
    candidateResponse: 'WebSockets maintain a persistent full-duplex TCP connection, reducing header overhead and latency compared to periodic HTTP request polling.',
    role: 'Senior Full-Stack Engineer',
    currentQuestion: {
      questionText: 'Can you explain how WebSockets differ from HTTP polling?',
      expectedPoints: ['Full-duplex', 'Persistent connection', 'Latency reduction'],
    },
    nextQuestion: {
      questionText: 'How do you handle horizontal scaling and state when running multiple WebSocket server instances?',
    },
    onToken: (tok) => {
      streamed += tok;
    },
    onComplete: (res) => {
      console.log('Stream completed. Latency:', res.totalLatencyMs, 'ms');
      console.log('AI Response:', res.fullText);
    },
  });

  // 2. Test LLM-as-a-Judge Evaluation
  console.log('\n2. Testing Evaluation Service...');
  const mockSession = {
    sessionToken: 'test-session-401',
    role: 'Senior Full-Stack Engineer',
    transcript: [
      { speaker: 'ai', text: 'Can you explain how WebSockets differ from HTTP polling?' },
      { speaker: 'candidate', text: 'WebSockets maintain a persistent full-duplex TCP connection, reducing header overhead and latency compared to periodic HTTP request polling.' },
      { speaker: 'ai', text: 'How do you handle horizontal scaling with multiple instances?' },
      { speaker: 'candidate', text: 'We use Redis Pub/Sub adapter to broadcast messages across isolated Node.js instances behind an Nginx load balancer.' },
    ],
  };

  const report = await evaluationService.evaluateSession(mockSession);
  console.log('Score:', report.overallScore, 'Status:', report.status);
  console.log('Breakdown count:', report.breakdown.length);
  console.log('Personalized Study Plan items:', report.personalizedStudyPlan?.length || 0);

  if (report.overallScore >= 0 && report.breakdown.length > 0) {
    console.log('\n Phase 4 Services Verified Successfully!');
  } else {
    console.error('\n Phase 4 Verification Failed');
  }
}

testPhase4().catch(console.error);
