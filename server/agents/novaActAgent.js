/**
 * Nova Act Agent Service
 * Handles DOM-to-action reasoning using Amazon Nova Act
 * for visual/intent-based UI interaction.
 *
 * Falls back to robust heuristic selector matching when the
 * Nova API is unavailable or credentials are not configured.
 */
class NovaActAgent {
  constructor() {
    this.region = process.env.AWS_REGION || 'us-east-1';
    this.modelId = 'amazon.nova-lite-v1:0';
  }

  /**
   * Analyze page state and determine the best action.
   * Uses visual understanding instead of brittle selectors.
   */
  async analyzeAndAct(pageState, intendedAction) {
    try {
      return await this.callNovaAct(pageState, intendedAction);
    } catch (error) {
      return this.visualHeuristicFallback(pageState, intendedAction);
    }
  }

  /**
   * Call Nova via AWS Bedrock SDK (proper Sig V4 auth)
   */
  async callNovaAct(pageState, intendedAction) {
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

    const prompt = `You are an AI UI testing agent. Analyze the following page state and determine how to perform the intended action.

Page Title: ${pageState.title}
Page URL: ${pageState.url}
Visible Text: ${pageState.visibleText}
Interactive Elements: ${JSON.stringify(pageState.elements)}

Intended Action: ${JSON.stringify(intendedAction)}

Based on visual understanding, determine the best selector or method to perform this action.
Return JSON (no markdown fences) with:
{
  "selector": "best CSS selector",
  "fallbackSelectors": ["alternative selectors"],
  "confidence": 0.95,
  "reasoning": "why this selector was chosen",
  "method": "click|type|etc"
}`;

    const payload = {
      modelId: this.modelId,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify({
        messages: [{ role: 'user', content: [{ text: prompt }] }],
        inferenceConfig: { maxTokens: 1024, temperature: 0.2 }
      })
    };

    const command = new InvokeModelCommand(payload);
    const response = await client.send(command);

    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    const text = responseBody?.output?.message?.content?.[0]?.text || '';

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    return jsonMatch
      ? JSON.parse(jsonMatch[0])
      : this.visualHeuristicFallback(pageState, intendedAction);
  }

  /**
   * Visual heuristic fallback — finds elements by text content,
   * aria labels, placeholders, and semantic meaning.
   */
  visualHeuristicFallback(pageState, intendedAction) {
    const element = intendedAction.element || '';
    const elementLower = element.toLowerCase();
    const selectors = [];
    const fallbacks = [];

    if (elementLower.includes('email')) {
      selectors.push('input[type="email"]', 'input[name*="email"]', 'input[placeholder*="email" i]');
    }
    if (elementLower.includes('password')) {
      selectors.push('input[type="password"]', 'input[name*="password"]', 'input[placeholder*="password" i]');
    }
    if (elementLower.includes('name') && !elementLower.includes('user')) {
      selectors.push('input[name*="name"]', 'input[placeholder*="name" i]');
    }
    if (elementLower.includes('username')) {
      selectors.push('input[name*="username"]', 'input[placeholder*="username" i]');
    }
    if (elementLower.includes('button') || elementLower.includes('submit') || elementLower.includes('click')) {
      const btnText = element.replace(/button|click|submit/gi, '').trim();
      if (btnText) selectors.push(`button:has-text("${btnText}")`);
      selectors.push('button[type="submit"]', 'input[type="submit"]');
    }
    if (elementLower.includes('link')) {
      const linkText = element.replace(/link/gi, '').trim();
      if (linkText) selectors.push(`a:has-text("${linkText}")`);
    }
    if (elementLower.includes('signup') || elementLower.includes('sign up') || elementLower.includes('create account')) {
      selectors.push('button:has-text("Sign Up")', 'button:has-text("Create Account")', 'a:has-text("Sign Up")');
    }
    if (elementLower.includes('login') || elementLower.includes('sign in')) {
      selectors.push('button:has-text("Log In")', 'button:has-text("Sign In")', 'a:has-text("Login")');
    }
    if (elementLower.includes('forgot') || elementLower.includes('reset')) {
      selectors.push('a:has-text("Forgot")', 'a:has-text("Reset")', 'button:has-text("Reset")');
    }
    if (elementLower.includes('amount')) {
      selectors.push('input[name*="amount"]', 'input[placeholder*="amount" i]', 'input[type="number"]');
    }
    if (elementLower.includes('recipient')) {
      selectors.push('input[name*="recipient"]', 'input[placeholder*="recipient" i]');
    }
    if (elementLower.includes('success') || elementLower.includes('message') || elementLower.includes('confirmation')) {
      selectors.push('.success', '.alert-success', '[role="alert"]', '.message', '.notification');
    }
    if (elementLower.includes('dashboard') || elementLower.includes('welcome')) {
      selectors.push('h1', 'h2', '.dashboard', '.welcome', '[data-testid="dashboard"]');
    }

    fallbacks.push(
      `text="${element}"`,
      `[aria-label*="${element}" i]`,
      `[placeholder*="${element}" i]`,
      `[title*="${element}" i]`
    );

    return {
      selector: selectors[0] || fallbacks[0],
      fallbackSelectors: [...selectors.slice(1), ...fallbacks],
      confidence: selectors.length > 0 ? 0.75 : 0.5,
      reasoning: `Heuristic match based on element description: "${element}"`,
      method: intendedAction.action || 'click'
    };
  }

  /**
   * Self-healing: when a selector fails, try alternatives
   */
  async selfHeal(page, originalSelector, fallbackSelectors, action) {
    const results = {
      healed: false,
      usedSelector: null,
      attempts: []
    };

    for (const selector of fallbackSelectors) {
      try {
        const element = await page.$(selector);
        if (element) {
          const isVisible = await element.isVisible();
          if (isVisible) {
            results.healed = true;
            results.usedSelector = selector;
            results.attempts.push({ selector, status: 'success' });
            return results;
          }
        }
        results.attempts.push({ selector, status: 'not_found_or_hidden' });
      } catch (e) {
        results.attempts.push({ selector, status: 'error', message: e.message });
      }
    }

    // Last resort: find by visible text content
    try {
      const textContent = originalSelector
        .replace(/.*"([^"]*)".*/, '$1')
        .replace(/.*text=/, '');
      if (textContent && textContent !== originalSelector) {
        const byText = await page.$(`text="${textContent}"`);
        if (byText && await byText.isVisible()) {
          results.healed = true;
          results.usedSelector = `text="${textContent}"`;
          results.attempts.push({ selector: `text="${textContent}"`, status: 'text_fallback_success' });
        }
      }
    } catch (e) { /* ignore */ }

    return results;
  }
}

module.exports = new NovaActAgent();