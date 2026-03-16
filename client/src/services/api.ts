import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
});

export interface TestStep {
  step: number;
  action: string;
  element?: string;
  target?: string;
  value?: string;
  expected?: string;
  description: string;
  duration?: number;
  chaosCategory?: string;
}

export interface TestPlan {
  testId: string;
  name: string;
  targetUrl: string;
  steps: TestStep[];
  createdAt: string;
  status: string;
  chaosMode?: boolean;
}

export interface StepResult {
  step: number;
  action: string;
  description: string;
  status: 'passed' | 'failed' | 'error' | 'skipped' | 'pending';
  statusIcon: string;
  duration: number;
  screenshot: string | null;
  error?: string;
  healingApplied: boolean;
  healingDetails?: {
    originalSelector: string;
    healedSelector: string;
    message: string;
  };
}

export interface Bug {
  bugId: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  stepsToReproduce: string[];
  expected: string;
  actual: string;
  screenshot: string | null;
  consoleLogs: { type: string; text: string }[];
  chaosCategory?: string;
  timestamp: string;
}

export interface TestReport {
  reportId: string;
  testId: string;
  testName: string;
  targetUrl: string;
  status: 'PASSED' | 'FAILED';
  createdAt: string;
  chaosMode: boolean;
  summary: {
    totalSteps: number;
    passed: number;
    failed: number;
    errors: number;
    passRate: number;
  };
  steps: StepResult[];
  bugs: Bug[];
  consoleLogs: { type: string; text: string; timestamp: string }[];
  healingEvents: {
    step: number;
    details: { originalSelector: string; healedSelector: string; message: string };
  }[];
}

export const testService = {
  async planAndRun(testDescription: string, targetUrl: string, chaosMode: boolean) {
    const { data } = await api.post('/tests/run', { testDescription, targetUrl, chaosMode });
    return data;
  },

  async createPlan(testDescription: string, targetUrl: string) {
    const { data } = await api.post('/tests/plan', { testDescription, targetUrl });
    return data;
  },

  async executePlan(testPlan: TestPlan, chaosMode: boolean) {
    const { data } = await api.post('/tests/execute', { testPlan, chaosMode });
    return data;
  },

  async getTestStatus(testId: string) {
    const { data } = await api.get(`/tests/${testId}`);
    return data;
  },

  async listTests() {
    const { data } = await api.get('/tests');
    return data.tests;
  },
};

export const reportService = {
  async listReports() {
    const { data } = await api.get('/reports');
    return data.reports;
  },

  async getReport(reportId: string) {
    const { data } = await api.get(`/reports/${reportId}`);
    return data.report;
  },

  async getBugs(reportId: string) {
    const { data } = await api.get(`/reports/${reportId}/bugs`);
    return data.bugs;
  },

  downloadPdfUrl(reportId: string) {
    return `${API_URL}/api/reports/${reportId}/pdf`;
  },
};

export const githubService = {
  async createIssue(bug: Bug, reportMetadata: { testName: string; targetUrl: string }) {
    const { data } = await api.post('/github/create-issue', { bug, reportMetadata });
    return data;
  },

  async previewIssue(bug: Bug, reportMetadata: { testName: string; targetUrl: string }) {
    const { data } = await api.post('/github/preview', { bug, reportMetadata });
    return data;
  },
};

export default api;