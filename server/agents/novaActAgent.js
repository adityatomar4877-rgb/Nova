class NovaActAgent {
  constructor() {
    this.region = process.env.AWS_REGION || 'us-east-1';
    this.modelId = 'amazon.nova-lite-v1:0';
  }

  // Set USE_NOVA_API=true in .env to enable AI-powered element resolution
  async analyzeAndAct(pageState, intendedAction) {
    const useApi = process.env.USE_NOVA_API === 'true';

    if (useApi) {
      try {
        const result = await this.callNovaAct(pageState, intendedAction);
        if (result && typeof result.selector === 'string' && result.selector.length > 0) {
          return result;
        }
      } catch (err) {
        // Silently fall through to heuristic
      }
    }

    return this.visualHeuristicFallback(pageState, intendedAction);
  }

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

Return JSON (no markdown fences) with:
{
  "selector": "best CSS selector",
  "fallbackSelectors": ["alternative selectors"],
  "confidence": 0.95,
  "reasoning": "why this selector was chosen",
  "method": "click|type|etc"
}`;

    let response;
    try {
      const command = new InvokeModelCommand({
        modelId: this.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          messages: [{ role: 'user', content: [{ text: prompt }] }],
          inferenceConfig: { maxTokens: 1024, temperature: 0.2 }
        })
      });
      response = await client.send(command);
    } catch (err) {
      throw new Error(this._errorMessage(err));
    }

    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    const text = responseBody?.output?.message?.content?.[0]?.text || '';
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON in Nova response');
    return JSON.parse(jsonMatch[0]);
  }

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
      selectors.push('h1', 'h2', '.dashboard', '.welcome');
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
      reasoning: `Heuristic match for: "${element}"`,
      method: intendedAction.action || 'click'
    };
  }

  async selfHeal(page, originalSelector, fallbackSelectors, action) {
    const results = { healed: false, usedSelector: null, attempts: [] };

    for (const selector of fallbackSelectors) {
      try {
        const el = await page.$(selector);
        if (el && await el.isVisible()) {
          results.healed = true;
          results.usedSelector = selector;
          results.attempts.push({ selector, status: 'success' });
          return results;
        }
        results.attempts.push({ selector, status: 'not_found_or_hidden' });
      } catch (e) {
        results.attempts.push({ selector, status: 'error', message: e.message });
      }
    }

    // Last resort: text content match
    try {
      const textContent = originalSelector.replace(/.*"([^"]*)".*/, '$1').replace(/.*text=/, '');
      if (textContent && textContent !== originalSelector) {
        const byText = await page.$(`text="${textContent}"`);
        if (byText && await byText.isVisible()) {
          results.healed = true;
          results.usedSelector = `text="${textContent}"`;
          results.attempts.push({ selector: `text="${textContent}"`, status: 'text_fallback_success' });
        }
      }
    } catch { /* ignore */ }

    return results;
  }

  _errorMessage(err) {
    if (!err) return 'unknown error';
    if (typeof err === 'string') return err;
    if (err.message) return err.message;
    if (err.Code) return err.Code;
    if (err.code) return err.code;
    if (err.name) return err.name;
    try { return JSON.stringify(err); } catch { return 'unknown error'; }
  }
}

module.exports = new NovaActAgent();