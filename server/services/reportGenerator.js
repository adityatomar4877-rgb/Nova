const { v4: uuidv4 } = require('uuid');

/**
 * Report Generator Service
 * Creates detailed, human-readable bug reports with
 * screenshots, console logs, and reproduction steps.
 */
class ReportGenerator {
  /**
   * Generate a full test execution report
   */
  generateReport(testPlan, executionResults) {
    const reportId = uuidv4();
    const now = new Date().toISOString();

    const overallStatus = executionResults.failed > 0 || executionResults.errors > 0
      ? 'FAILED' : 'PASSED';

    const report = {
      reportId,
      testId: testPlan.testId,
      testName: testPlan.name,
      targetUrl: testPlan.targetUrl,
      status: overallStatus,
      createdAt: now,
      chaosMode: testPlan.chaosMode || false,
      summary: {
        totalSteps: executionResults.totalSteps,
        passed: executionResults.passed,
        failed: executionResults.failed,
        errors: executionResults.errors,
        passRate: executionResults.totalSteps > 0
          ? Math.round((executionResults.passed / executionResults.totalSteps) * 100)
          : 0
      },
      steps: executionResults.results.map(r => ({
        ...r,
        statusIcon: this.getStatusIcon(r.status)
      })),
      bugs: this.extractBugs(testPlan, executionResults),
      consoleLogs: executionResults.consoleLogs || [],
      healingEvents: executionResults.results.filter(r => r.healingApplied).map(r => ({
        step: r.step,
        details: r.healingDetails
      }))
    };

    return report;
  }

  /**
   * Extract individual bug reports from failed steps
   */
  extractBugs(testPlan, executionResults) {
    const bugs = [];
    const failedSteps = executionResults.results.filter(
      r => r.status === 'failed' || r.status === 'error'
    );

    for (const failed of failedSteps) {
      const correspondingStep = testPlan.steps.find(s => s.step === failed.step);
      bugs.push({
        bugId: uuidv4(),
        severity: this.determineSeverity(failed, correspondingStep),
        title: `${correspondingStep?.description || `Step ${failed.step}`} - ${failed.status.toUpperCase()}`,
        description: this.generateBugDescription(failed, correspondingStep),
        stepsToReproduce: this.generateReproSteps(testPlan, failed.step),
        expected: correspondingStep?.expected || 'Action should complete successfully',
        actual: failed.error || 'Action failed',
        screenshot: failed.screenshot,
        consoleLogs: executionResults.consoleLogs?.filter(log => log.type === 'error') || [],
        chaosCategory: correspondingStep?.chaosCategory || null,
        timestamp: new Date().toISOString()
      });
    }

    return bugs;
  }

  generateBugDescription(failedResult, step) {
    if (step?.chaosCategory) {
      return `During chaos testing (${step.chaosCategory}), the application ${
        failedResult.status === 'error' ? 'threw an error' : 'exhibited unexpected behavior'
      } when processing adversarial input. ${failedResult.error || ''}`;
    }
    return `The test step "${step?.description || `Step ${failedResult.step}`}" ${
      failedResult.status === 'error' ? 'encountered an error' : 'failed verification'
    }. ${failedResult.error || ''}`;
  }

  generateReproSteps(testPlan, failedStepNum) {
    return testPlan.steps
      .filter(s => s.step <= failedStepNum)
      .map(s => `${s.step}. ${s.description}`);
  }

  determineSeverity(failedResult, step) {
    if (failedResult.status === 'error') return 'critical';
    if (step?.chaosCategory === 'SQL Injection' || step?.chaosCategory === 'XSS Attack') return 'high';
    if (step?.action === 'verify') return 'medium';
    return 'low';
  }

  getStatusIcon(status) {
    const icons = { passed: '✅', failed: '❌', error: '🔴', skipped: '⏭️', pending: '⏳' };
    return icons[status] || '❓';
  }

  /**
   * Format report as markdown for display
   */
  formatAsMarkdown(report) {
    let md = `# 🐛 Bug Report: ${report.testName}\n\n`;
    md += `**Status:** ${report.status === 'PASSED' ? '✅ PASSED' : '❌ FAILED'}\n`;
    md += `**Target URL:** ${report.targetUrl}\n`;
    md += `**Date:** ${report.createdAt}\n`;
    md += `**Chaos Mode:** ${report.chaosMode ? '🔥 Enabled' : 'Disabled'}\n\n`;

    md += `## Summary\n`;
    md += `| Metric | Value |\n|--------|-------|\n`;
    md += `| Total Steps | ${report.summary.totalSteps} |\n`;
    md += `| Passed | ${report.summary.passed} |\n`;
    md += `| Failed | ${report.summary.failed} |\n`;
    md += `| Errors | ${report.summary.errors} |\n`;
    md += `| Pass Rate | ${report.summary.passRate}% |\n\n`;

    if (report.bugs.length > 0) {
      md += `## Bugs Found (${report.bugs.length})\n\n`;
      for (const bug of report.bugs) {
        md += `### ${bug.severity.toUpperCase()}: ${bug.title}\n\n`;
        md += `${bug.description}\n\n`;
        md += `**Steps to Reproduce:**\n`;
        bug.stepsToReproduce.forEach(step => { md += `${step}\n`; });
        md += `\n**Expected:** ${bug.expected}\n`;
        md += `**Actual:** ${bug.actual}\n\n`;
        if (bug.screenshot) md += `📸 Screenshot: ${bug.screenshot}\n\n`;
        md += `---\n\n`;
      }
    }

    if (report.healingEvents.length > 0) {
      md += `## 🔧 Self-Healing Events\n\n`;
      for (const event of report.healingEvents) {
        md += `- Step ${event.step}: ${event.details?.message || 'Selector healed'}\n`;
        md += `  - Original: \`${event.details?.originalSelector}\`\n`;
        md += `  - Healed to: \`${event.details?.healedSelector}\`\n`;
      }
    }

    return md;
  }
}

module.exports = new ReportGenerator();
