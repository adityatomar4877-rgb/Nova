const { v4: uuidv4 } = require('uuid');

/**
 * Test Planner Service
 * Uses Amazon Nova 2 Lite to convert natural language test descriptions
 * into structured, executable test steps.
 */
class TestPlanner {
  constructor() {
    this.apiKey = process.env.NOVA_API_KEY;
    this.endpoint = process.env.NOVA_API_ENDPOINT;
  }

  /**
   * Convert natural language test description to structured test plan
   */
  async generateTestPlan(naturalLanguageTest, targetUrl) {
    const testId = uuidv4();

    try {
      // Attempt Nova 2 Lite API call
      const steps = await this.callNovaAPI(naturalLanguageTest, targetUrl);
      return {
        testId,
        name: naturalLanguageTest,
        targetUrl,
        steps,
        createdAt: new Date().toISOString(),
        status: 'planned'
      };
    } catch (error) {
      console.warn('⚠️  Nova API unavailable, using intelligent fallback planner');
      const steps = this.intelligentFallbackPlan(naturalLanguageTest, targetUrl);
      return {
        testId,
        name: naturalLanguageTest,
        targetUrl,
        steps,
        createdAt: new Date().toISOString(),
        status: 'planned'
      };
    }
  }

  /**
   * Call Amazon Nova 2 Lite for test plan generation
   */
  async callNovaAPI(testDescription, targetUrl) {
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
Return ONLY the JSON array.`;

    // Amazon Bedrock / Nova API integration
    const axios = require('axios');
    const response = await axios.post(
      `${this.endpoint}/model/amazon.nova-lite-v1:0/invoke`,
      {
        inputText: prompt,
        textGenerationConfig: {
          maxTokenCount: 2048,
          temperature: 0.3,
          topP: 0.9
        }
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        timeout: 30000
      }
    );

    const responseText = response.data.results?.[0]?.outputText || '';
    const jsonMatch = responseText.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    throw new Error('Could not parse Nova response');
  }

  /**
   * Intelligent fallback planner that parses natural language
   * and generates reasonable test steps without AI API
   */
  intelligentFallbackPlan(testDescription, targetUrl) {
    const desc = testDescription.toLowerCase();
    const steps = [];
    let stepNum = 1;

    // Navigate to the target URL first
    steps.push({
      step: stepNum++,
      action: 'navigate',
      target: targetUrl,
      description: `Navigate to ${targetUrl}`
    });

    steps.push({
      step: stepNum++,
      action: 'screenshot',
      description: 'Capture initial page state'
    });

    // Detect signup/registration flow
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

    // Detect login flow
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

    // Detect password reset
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

    // Detect transfer / payment flow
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

    // Detect cart / checkout flow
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

    // Final screenshot
    steps.push({
      step: stepNum++,
      action: 'screenshot',
      description: 'Capture final page state'
    });

    return steps;
  }
}

module.exports = new TestPlanner();
