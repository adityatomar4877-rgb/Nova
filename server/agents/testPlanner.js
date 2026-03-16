const { v4: uuidv4 } = require('uuid');

class TestPlanner {
  constructor() {
    this.region = process.env.AWS_REGION || 'us-east-1';
    this.modelId = 'amazon.nova-lite-v1:0';
  }

  async generateTestPlan(naturalLanguageTest, targetUrl) {
    const testId = uuidv4();

    // Set USE_NOVA_API=true in .env to enable AI-powered planning
    const useApi = process.env.USE_NOVA_API === 'true';

    let steps = null;
    if (useApi) {
      try {
        steps = await this.callNovaAPI(naturalLanguageTest, targetUrl);
      } catch (err) {
        console.warn(`⚠️  Nova API unavailable (${this._errorMessage(err)}), using fallback planner`);
      }
    }

    if (!Array.isArray(steps) || steps.length === 0) {
      steps = this.intelligentFallbackPlan(naturalLanguageTest, targetUrl);
    }

    return {
      testId,
      name: naturalLanguageTest,
      targetUrl,
      steps,
      createdAt: new Date().toISOString(),
      status: 'planned'
    };
  }

  async callNovaAPI(testDescription, targetUrl) {
    if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
      throw new Error('AWS credentials not configured');
    }

    let BedrockRuntimeClient, InvokeModelCommand;
    try {
      ({ BedrockRuntimeClient, InvokeModelCommand } =
        require('@aws-sdk/client-bedrock-runtime'));
    } catch {
      throw new Error('@aws-sdk/client-bedrock-runtime not installed');
    }

    const client = new BedrockRuntimeClient({ region: this.region });

    const prompt = `You are an expert QA test planner. Convert the following natural language test description into structured test steps.

Target URL: ${targetUrl}
Test Description: "${testDescription}"

Return a JSON array of test steps with this exact format:
[
  { "step": 1, "action": "navigate", "target": "/page", "description": "Navigate to page" },
  { "step": 2, "action": "type", "element": "element description", "value": "text to type", "description": "Type into field" },
  { "step": 3, "action": "click", "element": "element description", "description": "Click element" },
  { "step": 4, "action": "verify", "element": "element description", "expected": "expected state", "description": "Verify element" }
]

Valid actions: navigate, click, type, verify, scroll, wait, screenshot, hover
Return ONLY the JSON array, no markdown fences.`;

    let response;
    try {
      const command = new InvokeModelCommand({
        modelId: this.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          messages: [{ role: 'user', content: [{ text: prompt }] }],
          inferenceConfig: { maxTokens: 2048, temperature: 0.3, topP: 0.9 }
        })
      });
      response = await client.send(command);
    } catch (err) {
      // Normalise AWS ServiceException → plain Error so it logs cleanly
      throw new Error(this._errorMessage(err));
    }

    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    const responseText = responseBody?.output?.message?.content?.[0]?.text || '';

    const jsonMatch = responseText.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    throw new Error('Nova response did not contain a valid JSON array');
  }

  // Safely extract a message string from any error type
  _errorMessage(err) {
    if (!err) return 'unknown error';
    if (typeof err === 'string') return err;
    if (err.message) return err.message;
    if (err.Code) return err.Code;          // AWS error codes
    if (err.code) return err.code;
    if (err.name) return err.name;
    try { return JSON.stringify(err); } catch { return 'unknown error'; }
  }

  intelligentFallbackPlan(testDescription, targetUrl) {
    const desc = testDescription.toLowerCase();
    const steps = [];
    let stepNum = 1;

    steps.push({ step: stepNum++, action: 'navigate', target: targetUrl, description: `Navigate to ${targetUrl}` });
    steps.push({ step: stepNum++, action: 'screenshot', description: 'Capture initial page state' });

    if (desc.includes('signup') || desc.includes('sign up') || desc.includes('register')) {
      steps.push(
        { step: stepNum++, action: 'click', element: 'signup link or button', description: 'Navigate to signup page' },
        { step: stepNum++, action: 'screenshot', description: 'Capture signup page' },
        { step: stepNum++, action: 'type', element: 'name input field', value: 'Test User', description: 'Enter full name' },
        { step: stepNum++, action: 'type', element: 'email input field', value: 'testuser@example.com', description: 'Enter email address' },
        { step: stepNum++, action: 'type', element: 'password input field', value: 'SecurePass123!', description: 'Enter password' },
        { step: stepNum++, action: 'click', element: 'create account or signup button', description: 'Submit signup form' },
        { step: stepNum++, action: 'wait', duration: 2000, description: 'Wait for form submission' },
        { step: stepNum++, action: 'screenshot', description: 'Capture result after signup' },
        { step: stepNum++, action: 'verify', element: 'success message or dashboard', expected: 'visible', description: 'Verify signup succeeded' }
      );
    }

    if (desc.includes('login') || desc.includes('log in') || desc.includes('sign in')) {
      steps.push(
        { step: stepNum++, action: 'click', element: 'login link or button', description: 'Navigate to login page' },
        { step: stepNum++, action: 'screenshot', description: 'Capture login page' },
        { step: stepNum++, action: 'type', element: 'email or username input', value: 'testuser@example.com', description: 'Enter email' },
        { step: stepNum++, action: 'type', element: 'password input', value: 'SecurePass123!', description: 'Enter password' },
        { step: stepNum++, action: 'click', element: 'login or sign in button', description: 'Submit login form' },
        { step: stepNum++, action: 'wait', duration: 2000, description: 'Wait for login' },
        { step: stepNum++, action: 'screenshot', description: 'Capture post-login state' },
        { step: stepNum++, action: 'verify', element: 'dashboard or welcome message', expected: 'visible', description: 'Verify login succeeded' }
      );
    }

    if (desc.includes('password reset') || desc.includes('forgot password') || desc.includes('reset password')) {
      steps.push(
        { step: stepNum++, action: 'click', element: 'forgot password or reset link', description: 'Click forgot password' },
        { step: stepNum++, action: 'screenshot', description: 'Capture password reset page' },
        { step: stepNum++, action: 'type', element: 'email input', value: 'testuser@example.com', description: 'Enter email for reset' },
        { step: stepNum++, action: 'click', element: 'send reset or submit button', description: 'Submit reset request' },
        { step: stepNum++, action: 'wait', duration: 2000, description: 'Wait for response' },
        { step: stepNum++, action: 'verify', element: 'confirmation message', expected: 'visible', description: 'Verify reset email sent' }
      );
    }

    if (desc.includes('transfer') || desc.includes('payment') || desc.includes('send money')) {
      steps.push(
        { step: stepNum++, action: 'click', element: 'transfer or payment link', description: 'Navigate to transfer page' },
        { step: stepNum++, action: 'screenshot', description: 'Capture transfer page' },
        { step: stepNum++, action: 'type', element: 'recipient input', value: 'john@example.com', description: 'Enter recipient' },
        { step: stepNum++, action: 'type', element: 'amount input', value: '100', description: 'Enter transfer amount' },
        { step: stepNum++, action: 'click', element: 'send or transfer button', description: 'Submit transfer' },
        { step: stepNum++, action: 'wait', duration: 2000, description: 'Wait for transfer' },
        { step: stepNum++, action: 'screenshot', description: 'Capture transfer result' },
        { step: stepNum++, action: 'verify', element: 'success message or confirmation', expected: 'visible', description: 'Verify transfer succeeded' }
      );
    }

    if (desc.includes('cart') || desc.includes('checkout') || desc.includes('purchase')) {
      steps.push(
        { step: stepNum++, action: 'click', element: 'cart or checkout link', description: 'Navigate to cart' },
        { step: stepNum++, action: 'screenshot', description: 'Capture cart page' },
        { step: stepNum++, action: 'verify', element: 'cart total or items', expected: 'correct values', description: 'Verify cart contents' },
        { step: stepNum++, action: 'click', element: 'checkout or proceed button', description: 'Proceed to checkout' },
        { step: stepNum++, action: 'wait', duration: 1000, description: 'Wait for checkout page' },
        { step: stepNum++, action: 'screenshot', description: 'Capture checkout result' }
      );
    }

    // Generic fallback if no flow matched
    if (steps.length === 2) {
      steps.push(
        { step: stepNum++, action: 'scroll', description: 'Scroll to explore the page' },
        { step: stepNum++, action: 'screenshot', description: 'Capture scrolled state' }
      );
    }

    steps.push({ step: stepNum++, action: 'screenshot', description: 'Capture final page state' });
    return steps;
  }
}

module.exports = new TestPlanner();