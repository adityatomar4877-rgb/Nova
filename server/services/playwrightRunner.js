const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const novaActAgent = require('../agents/novaActAgent');

/**
 * Playwright Runner Service
 * Executes structured test steps in a real browser.
 * Uses Nova Act agent for intent-based element resolution.
 */
class PlaywrightRunner {
  constructor(testId) {
    this.browser = null;
    this.context = null;
    this.page = null;
    this.consoleLogs = []; // Initialize here so it's always available
    // Namespace screenshots per test to avoid concurrency collisions
    this.testId = testId || `test_${Date.now()}`;
    this.screenshotDir = path.join(process.cwd(), 'screenshots', this.testId);
    if (!fs.existsSync(this.screenshotDir)) {
      fs.mkdirSync(this.screenshotDir, { recursive: true });
    }
  }

  async launch() {
    this.browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    this.context = await this.browser.newContext({
      viewport: { width: 1280, height: 720 },
      userAgent: 'AutonomousQABot/1.0'
    });
    this.page = await this.context.newPage();

    // Capture console logs
    this.page.on('console', msg => {
      this.consoleLogs.push({
        type: msg.type(),
        text: msg.text(),
        timestamp: new Date().toISOString()
      });
    });

    this.page.on('pageerror', error => {
      this.consoleLogs.push({
        type: 'error',
        text: error.message,
        timestamp: new Date().toISOString()
      });
    });

    return this.page;
  }

  async executeSteps(steps, targetUrl, onProgress, onLog) {
    const results = [];

    try {
      console.log(`🚀 Launching browser for test...`);
      await this.launch();
      console.log(`✅ Browser launched`);

      for (const step of steps) {
        console.log(`▶️  Step ${step.step}/${steps.length}: ${step.action} — ${step.description}`);

        const stepResult = await this.executeStep(step, targetUrl);
        results.push(stepResult);

        console.log(`   ${stepResult.status === 'passed' ? '✅' : '❌'} ${stepResult.status} (${stepResult.duration}ms)${stepResult.error ? ' — ' + stepResult.error : ''}`);

        if (onProgress) {
          onProgress({
            step: step.step,
            total: steps.length,
            result: stepResult
          });
        }

        // Small delay between steps for stability
        if (this.page) {
          await this.page.waitForTimeout(500);
        }
      }
    } catch (error) {
      console.error(`💥 Fatal runner error:`, error);
      const fatalResult = {
        step: 'fatal',
        status: 'error',
        error: error.message || String(error)
      };
      results.push(fatalResult);

      // Surface the fatal error via onProgress so the socket emits it
      if (onProgress) {
        onProgress({
          step: 0,
          total: steps.length,
          result: fatalResult
        });
      }
    } finally {
      await this.cleanup();
    }

    return {
      results,
      consoleLogs: this.consoleLogs,
      totalSteps: steps.length,
      passed: results.filter(r => r.status === 'passed').length,
      failed: results.filter(r => r.status === 'failed').length,
      errors: results.filter(r => r.status === 'error').length
    };
  }

  async executeStep(step, targetUrl) {
    const startTime = Date.now();
    const result = {
      step: step.step,
      action: step.action,
      description: step.description,
      status: 'pending',
      duration: 0,
      screenshot: null,
      healingApplied: false,
      healingDetails: null
    };

    try {
      switch (step.action) {
        case 'navigate': {
          const url = step.target.startsWith('http') ? step.target : `${targetUrl}${step.target}`;
          await this.page.goto(url, { waitUntil: 'networkidle', timeout: 15000 });
          result.status = 'passed';
          break;
        }

        case 'click': {
          const clickResult = await this.smartClick(step);
          result.status = clickResult.success ? 'passed' : 'failed';
          result.healingApplied = clickResult.healed;
          result.healingDetails = clickResult.details;
          if (!clickResult.success) result.error = clickResult.error;
          break;
        }

        case 'type': {
          const typeResult = await this.smartType(step);
          result.status = typeResult.success ? 'passed' : 'failed';
          result.healingApplied = typeResult.healed;
          result.healingDetails = typeResult.details;
          if (!typeResult.success) result.error = typeResult.error;
          break;
        }

        case 'verify': {
          const verifyResult = await this.smartVerify(step);
          result.status = verifyResult.success ? 'passed' : 'failed';
          if (!verifyResult.success) result.error = verifyResult.error;
          break;
        }

        case 'screenshot': {
          const screenshotPath = await this.takeScreenshot(`step_${step.step}`);
          result.screenshot = screenshotPath;
          result.status = 'passed';
          break;
        }

        case 'wait': {
          await this.page.waitForTimeout(step.duration || 1000);
          result.status = 'passed';
          break;
        }

        case 'scroll': {
          await this.page.evaluate(() => window.scrollBy(0, 300));
          result.status = 'passed';
          break;
        }

        case 'hover': {
          const hoverResult = await this.smartHover(step);
          result.status = hoverResult.success ? 'passed' : 'failed';
          break;
        }

        default:
          result.status = 'skipped';
          result.error = `Unknown action: ${step.action}`;
      }
    } catch (error) {
      result.status = 'error';
      result.error = error.message;
      try {
        result.screenshot = await this.takeScreenshot(`error_step_${step.step}`);
      } catch (e) { /* ignore screenshot error */ }
    }

    result.duration = Date.now() - startTime;
    return result;
  }

  /**
   * Smart click using Nova Act agent for element resolution
   */
  async smartClick(step) {
    const pageState = await this.getPageState();
    const resolution = await novaActAgent.analyzeAndAct(pageState, step);
    const { selector, fallbackSelectors } = resolution;

    try {
      await this.page.click(selector, { timeout: 5000 });
      return { success: true, healed: false, details: null };
    } catch (e) {
      // Self-healing: try fallback selectors
      console.log(`🔧 Self-healing: Primary selector failed: ${selector}`);
      const healResult = await novaActAgent.selfHeal(this.page, selector, fallbackSelectors, 'click');

      if (healResult.healed) {
        try {
          await this.page.click(healResult.usedSelector, { timeout: 5000 });
          console.log(`✅ Self-healed: Used ${healResult.usedSelector}`);
          return {
            success: true,
            healed: true,
            details: {
              originalSelector: selector,
              healedSelector: healResult.usedSelector,
              message: 'Selector changed but element visually identified.',
              attempts: healResult.attempts
            }
          };
        } catch (e2) { /* fall through */ }
      }

      return {
        success: false,
        healed: false,
        error: `Could not find element: ${step.element}`,
        details: { attempts: healResult.attempts }
      };
    }
  }

  /**
   * Smart type using intent-based element finding
   */
  async smartType(step) {
    const pageState = await this.getPageState();
    const resolution = await novaActAgent.analyzeAndAct(pageState, { ...step, action: 'type' });
    const { selector, fallbackSelectors } = resolution;

    try {
      await this.page.fill(selector, step.value, { timeout: 5000 });
      return { success: true, healed: false };
    } catch (e) {
      const healResult = await novaActAgent.selfHeal(this.page, selector, fallbackSelectors, 'type');
      if (healResult.healed) {
        try {
          await this.page.fill(healResult.usedSelector, step.value, { timeout: 5000 });
          return {
            success: true,
            healed: true,
            details: {
              originalSelector: selector,
              healedSelector: healResult.usedSelector,
              message: 'Selector changed but element visually identified.'
            }
          };
        } catch (e2) { /* fall through */ }
      }
      return { success: false, healed: false, error: `Could not find input: ${step.element}` };
    }
  }

  /**
   * Smart verify using visual page analysis
   */
  async smartVerify(step) {
    try {
      const pageState = await this.getPageState();
      const resolution = await novaActAgent.analyzeAndAct(pageState, { ...step, action: 'verify' });
      const { selector, fallbackSelectors } = resolution;

      const allSelectors = [selector, ...fallbackSelectors];
      for (const sel of allSelectors) {
        try {
          const el = await this.page.$(sel);
          if (el && await el.isVisible()) return { success: true };
        } catch (e) { continue; }
      }

      // Check page text content as last resort
      const bodyText = await this.page.textContent('body');
      const expected = step.expected || step.element;
      if (bodyText.toLowerCase().includes(expected.toLowerCase())) {
        return { success: true };
      }

      return { success: false, error: `Could not verify: ${step.element}` };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async smartHover(step) {
    const pageState = await this.getPageState();
    const resolution = await novaActAgent.analyzeAndAct(pageState, step);
    try {
      await this.page.hover(resolution.selector, { timeout: 5000 });
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  async getPageState() {
    try {
      return await this.page.evaluate(() => {
        const elements = [];
        const interactiveElements = document.querySelectorAll(
          'a, button, input, select, textarea, [role="button"], [onclick], [tabindex]'
        );
        interactiveElements.forEach((el, i) => {
          if (i < 50) { // limit to first 50
            elements.push({
              tag: el.tagName.toLowerCase(),
              type: el.type || '',
              text: el.innerText?.substring(0, 100) || '',
              placeholder: el.placeholder || '',
              ariaLabel: el.getAttribute('aria-label') || '',
              name: el.name || '',
              id: el.id || '',
              className: el.className?.toString()?.substring(0, 100) || '',
              visible: el.offsetParent !== null
            });
          }
        });
        return {
          title: document.title,
          url: window.location.href,
          visibleText: document.body.innerText.substring(0, 2000),
          elements
        };
      });
    } catch {
      return { title: '', url: '', visibleText: '', elements: [] };
    }
  }

  async takeScreenshot(name) {
    const filename = `${name}_${Date.now()}.png`;
    const filepath = path.join(this.screenshotDir, filename);
    await this.page.screenshot({ path: filepath, fullPage: false });
    // Return URL path using per-test subdirectory
    return `/screenshots/${this.testId}/${filename}`;
  }

  async cleanup() {
    try {
      if (this.browser) await this.browser.close();
    } catch (e) { /* ignore */ }
    this.browser = null;
    this.context = null;
    this.page = null;
  }
}

module.exports = PlaywrightRunner;