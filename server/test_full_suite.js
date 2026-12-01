import dotenv from 'dotenv';
dotenv.config();

const BASE_URL = 'http://127.0.0.1:5001';

async function runFullIntegrationTest() {
  console.log('=====================================================');
  console.log('🧪 HireYou Platform End-to-End Integration Test Suite');
  console.log('=====================================================');

  let authToken = null;
  let testUser = null;
  let testResumeId = null;
  let testJdId = null;
  let testSessionToken = null;

  // 1. Health Check
  console.log('\n[1/7] Testing Backend Health Status...');
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  const healthData = await healthRes.json();
  if (healthRes.ok && healthData.status === 'online') {
    console.log(' Backend Health Status: ONLINE');
  } else {
    throw new Error(`Health check failed: ${JSON.stringify(healthData)}`);
  }

  // 2. Authentication: Register and Login
  console.log('\n[2/7] Testing Authentication (Register & Login)...');
  const uniqueEmail = `test_candidate_${Date.now()}@example.com`;
  const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Aarav Sharma',
      email: uniqueEmail,
      password: 'Password123!',
      targetRole: 'Senior Full-Stack Engineer',
      experienceLevel: 'senior',
      skills: ['React', 'Node.js', 'WebSockets', 'MongoDB'],
    }),
  });
  const regData = await regRes.json();
  if (!regRes.ok || !regData.token) {
    throw new Error(`Registration failed: ${JSON.stringify(regData)}`);
  }
  authToken = regData.token;
  testUser = regData.user;
  console.log(` User Registered Successfully (${testUser.email}, Token Issued)`);

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${authToken}`,
  };

  // 3. User Profile Verification
  console.log('\n[3/7] Verifying Authenticated Profile (/api/auth/me)...');
  const meRes = await fetch(`${BASE_URL}/api/auth/me`, { headers: authHeaders });
  const meData = await meRes.json();
  if (!meRes.ok || meData.user.email !== uniqueEmail) {
    throw new Error(`Profile retrieval failed: ${JSON.stringify(meData)}`);
  }
  console.log(` Profile Verified: ${meData.user.name} (${meData.user.targetRole})`);

  // 4. Job Description Analysis & Match
  console.log('\n[4/7] Testing Job Description Analysis (/api/jd/analyze)...');
  const jdRes = await fetch(`${BASE_URL}/api/jd/analyze`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      title: 'Senior Full-Stack Engineer',
      company: 'CloudScale',
      jdText: `
        Senior Full-Stack Engineer at CloudScale
        Requirements:
        - 4+ years experience with React, Node.js, and TypeScript.
        - Deep understanding of distributed caching with Redis and MongoDB.
        - Experience designing bi-directional WebSockets and low latency streaming systems.
        - Familiarity with Kubernetes, Docker, and CI/CD pipelines.
      `,
    }),
  });
  const jdData = await jdRes.json();
  if (!jdRes.ok || !jdData.jobDescription) {
    throw new Error(`JD Analysis failed: ${JSON.stringify(jdData)}`);
  }
  testJdId = jdData.jobDescription._id || jdData.jobDescription.id;
  console.log(` Job Description Analyzed: ${jdData.jobDescription.title} (${jdData.jobDescription.extractedSkills?.length || 0} skills detected)`);

  // 5. Interview Configuration & Question Sequencer
  console.log('\n[5/7] Testing Interview Setup & Question Sequencing (/api/interview/configure)...');
  const configRes = await fetch(`${BASE_URL}/api/interview/configure`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      role: 'Senior Full-Stack Engineer',
      interviewType: 'technical',
      difficulty: 'hard',
      durationMinutes: 30,
      questionCount: 3,
      topics: ['Real-Time WebSockets', 'System Architecture', 'Database Optimization'],
      jobDescriptionId: testJdId,
    }),
  });
  const configData = await configRes.json();
  if (!configRes.ok || !configData.sessionToken) {
    throw new Error(`Interview configuration failed: ${JSON.stringify(configData)}`);
  }
  testSessionToken = configData.sessionToken;
  console.log(` Interview Configured: ${testSessionToken}`);
  console.log(` Generated Questions: ${configData.interview?.generatedQuestions?.length || 0} items`);

  // 6. Session Retrieval Verification
  console.log('\n[6/7] Testing Session Retrieval (/api/interview/session/:token)...');
  const sessionRes = await fetch(`${BASE_URL}/api/interview/session/${testSessionToken}`, {
    headers: authHeaders,
  });
  const sessionData = await sessionRes.json();
  if (!sessionRes.ok || !sessionData.session) {
    throw new Error(`Session retrieval failed: ${JSON.stringify(sessionData)}`);
  }
  console.log(` Session Found: ${sessionData.session.sessionToken} (Status: ${sessionData.session.status})`);

  // 7. Post-Interview Report Evaluation
  console.log('\n[7/7] Testing Scorecard & Evaluation Report (/api/interviews/:sessionId/report)...');
  const reportRes = await fetch(`${BASE_URL}/api/interviews/${testSessionToken}/report`);
  const reportData = await reportRes.json();
  if (!reportRes.ok || !reportData.report) {
    throw new Error(`Report retrieval failed: ${JSON.stringify(reportData)}`);
  }
  console.log(` Scorecard Generated: Overall Score ${reportData.report.overallScore}/100, Status: ${reportData.report.status}`);
  console.log(` Breakdown items: ${reportData.report.breakdown?.length || 0}`);
  console.log(` Personalized Study Plan: ${reportData.report.personalizedStudyPlan?.length || 0} objectives`);

  console.log('\n=====================================================');
  console.log(' ALL 7 FULL-STACK SUBSYSTEMS PASSED WITH 100% SUCCESS!');
  console.log('=====================================================');
}

runFullIntegrationTest().catch((err) => {
  console.error('\n Test Suite Error:', err.message);
  process.exit(1);
});
