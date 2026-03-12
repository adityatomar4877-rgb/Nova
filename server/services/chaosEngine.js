/**
 * Chaos Engine Service
 * Generates edge case inputs and adversarial test data
 * to stress-test web applications and discover hidden bugs.
 */
class ChaosEngine {
  constructor() {
    this.chaosInputs = {
      sqlInjection: [
        "'; DROP TABLE users; --",
        "' OR '1'='1",
        "1; SELECT * FROM users",
        "' UNION SELECT null, username, password FROM users--",
        "admin'--",
        "') OR ('1'='1"
      ],
      xss: [
        '<script>alert("XSS")</script>',
        '<img src=x onerror=alert(1)>',
        '"><svg/onload=alert(1)>',
        "javascript:alert('xss')",
        '<iframe src="javascript:alert(1)">',
        '{{constructor.constructor("return this")()}}'
      ],
      extremeLength: [
        'A'.repeat(10000),
        'B'.repeat(50000),
        '📧'.repeat(5000),
        'test@' + 'a'.repeat(255) + '.com'
      ],
      invalidEmails: [
        'notanemail',
        '@nodomain',
        'user@',
        'user@.com',
        'user@domain..com',
        'user name@domain.com',
        'user@domain,com',
        '  @empty.com'
      ],
      specialCharacters: [
        '!@#$%^&*()_+={}[]|\\:;"\'<>,.?/~`',
        '零一二三四五六七八九',
        'مرحبا',
        '🎉🔥💀👻🤖',
        'null',
        'undefined',
        'NaN',
        'true',
        'false',
        '0',
        '-1',
        '999999999999999999999',
        '\t\n\r',
        '\x00\x01\x02',
        '../../../etc/passwd'
      ],
      emptyAndWhitespace: [
        '',
        ' ',
        '   ',
        '\t',
        '\n',
        '\r\n'
      ],
      boundaryValues: [
        '0',
        '-1',
        '-0.01',
        '0.001',
        '99999999.99',
        '-99999999.99',
        'Infinity',
        '-Infinity',
        'NaN'
      ]
    };
  }

  /**
   * Generate chaos test steps based on the existing test plan
   */
  generateChaosSteps(originalSteps) {
    const chaosSteps = [];
    let stepNum = 1;

    for (const step of originalSteps) {
      if (step.action === 'type') {
        // For each type action, generate multiple chaos variants
        const chaosCategories = [
          { name: 'SQL Injection', inputs: this.chaosInputs.sqlInjection },
          { name: 'XSS Attack', inputs: this.chaosInputs.xss },
          { name: 'Special Characters', inputs: this.chaosInputs.specialCharacters },
          { name: 'Empty Input', inputs: this.chaosInputs.emptyAndWhitespace },
        ];

        // Add email-specific chaos for email fields
        if (step.element?.toLowerCase().includes('email')) {
          chaosCategories.push({
            name: 'Invalid Email',
            inputs: this.chaosInputs.invalidEmails
          });
        }

        // Add amount-specific chaos for amount fields
        if (step.element?.toLowerCase().includes('amount') || step.element?.toLowerCase().includes('number')) {
          chaosCategories.push({
            name: 'Boundary Values',
            inputs: this.chaosInputs.boundaryValues
          });
        }

        for (const category of chaosCategories) {
          // Pick 2 random inputs from each category
          const selectedInputs = this.selectRandom(category.inputs, 2);
          for (const input of selectedInputs) {
            chaosSteps.push({
              step: stepNum++,
              action: 'type',
              element: step.element,
              value: input,
              description: `CHAOS [${category.name}]: Type "${input.substring(0, 50)}${input.length > 50 ? '...' : ''}" into ${step.element}`,
              chaosCategory: category.name,
              originalStep: step.step
            });
          }
        }

        // Add extreme length test
        chaosSteps.push({
          step: stepNum++,
          action: 'type',
          element: step.element,
          value: 'A'.repeat(10000),
          description: `CHAOS [Extreme Length]: Type 10000 characters into ${step.element}`,
          chaosCategory: 'Extreme Length',
          originalStep: step.step
        });
      }
    }

    return chaosSteps;
  }

  /**
   * Generate a complete chaos test plan
   */
  generateChaosTestPlan(originalPlan) {
    const chaosSteps = this.generateChaosSteps(originalPlan.steps);
    return {
      ...originalPlan,
      testId: originalPlan.testId + '_chaos',
      name: `[CHAOS MODE] ${originalPlan.name}`,
      steps: [
        // Start with navigation
        originalPlan.steps.find(s => s.action === 'navigate') || {
          step: 0, action: 'navigate', target: originalPlan.targetUrl,
          description: 'Navigate to target'
        },
        { step: 0.5, action: 'screenshot', description: 'Capture initial state for chaos testing' },
        ...chaosSteps,
        { step: 9999, action: 'screenshot', description: 'Capture final state after chaos testing' }
      ],
      chaosMode: true
    };
  }

  selectRandom(arr, count) {
    const shuffled = [...arr].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, Math.min(count, arr.length));
  }
}

module.exports = new ChaosEngine();
