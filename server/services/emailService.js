/**
 * Email Service
 * Sends notifications when scheduled tests complete.
 * Uses nodemailer with SMTP (or Gmail via env config).
 */
class EmailService {
    constructor() {
        this.configured = !!(
            process.env.EMAIL_HOST &&
            process.env.EMAIL_USER &&
            process.env.EMAIL_PASS
        );
    }

    _getTransporter() {
        let nodemailer;
        try {
            nodemailer = require('nodemailer');
        } catch {
            throw new Error('nodemailer is not installed. Run: npm install nodemailer');
        }

        return nodemailer.createTransport({
            host: process.env.EMAIL_HOST || 'smtp.gmail.com',
            port: parseInt(process.env.EMAIL_PORT || '587'),
            secure: process.env.EMAIL_SECURE === 'true',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
            },
        });
    }

    /**
     * Send a test-complete notification email
     */
    async sendTestComplete(toEmail, report, scheduleLabel) {
        if (!this.configured) {
            console.warn('⚠️  Email not configured — skipping notification');
            return { sent: false, reason: 'not_configured' };
        }

        const transporter = this._getTransporter();

        const status = report?.status || 'UNKNOWN';
        const passRate = report?.summary?.passRate ?? 0;
        const bugsFound = report?.bugs?.length || 0;
        const emoji = status === 'PASSED' ? '✅' : '❌';

        const subject = `${emoji} QA Bot: "${scheduleLabel}" — ${status}`;

        const bugRows = (report?.bugs || [])
            .slice(0, 5)
            .map(b => `
        <tr>
          <td style="padding:6px 12px;border-bottom:1px solid #eee;">${b.severity.toUpperCase()}</td>
          <td style="padding:6px 12px;border-bottom:1px solid #eee;">${b.title}</td>
        </tr>`)
            .join('');

        const html = `
<!DOCTYPE html>
<html>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f5f5f5;margin:0;padding:24px;">
  <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
    <div style="background:${status === 'PASSED' ? '#10b981' : '#ef4444'};padding:24px 32px;">
      <h1 style="color:#fff;margin:0;font-size:20px;">${emoji} ${status}: ${scheduleLabel}</h1>
      <p style="color:rgba(255,255,255,0.8);margin:6px 0 0;font-size:14px;">
        Autonomous QA Bot — Scheduled Test Result
      </p>
    </div>

    <div style="padding:24px 32px;">
      <div style="display:flex;gap:16px;margin-bottom:24px;">
        <div style="flex:1;background:#f9f9f9;border-radius:8px;padding:16px;text-align:center;">
          <div style="font-size:28px;font-weight:700;color:#111;">${passRate}%</div>
          <div style="font-size:12px;color:#888;margin-top:4px;">Pass Rate</div>
        </div>
        <div style="flex:1;background:#f9f9f9;border-radius:8px;padding:16px;text-align:center;">
          <div style="font-size:28px;font-weight:700;color:#111;">${report?.summary?.totalSteps || 0}</div>
          <div style="font-size:12px;color:#888;margin-top:4px;">Total Steps</div>
        </div>
        <div style="flex:1;background:#f9f9f9;border-radius:8px;padding:16px;text-align:center;">
          <div style="font-size:28px;font-weight:700;color:${bugsFound > 0 ? '#ef4444' : '#10b981'};">${bugsFound}</div>
          <div style="font-size:12px;color:#888;margin-top:4px;">Bugs Found</div>
        </div>
      </div>

      <p style="color:#555;font-size:14px;margin:0 0 6px;"><strong>Target URL:</strong> ${report?.targetUrl || 'N/A'}</p>
      <p style="color:#555;font-size:14px;margin:0 0 24px;"><strong>Ran at:</strong> ${new Date(report?.createdAt || Date.now()).toLocaleString()}</p>

      ${bugsFound > 0 ? `
      <h3 style="font-size:15px;font-weight:600;margin:0 0 12px;color:#111;">Bugs Found</h3>
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <thead>
          <tr style="background:#f9f9f9;">
            <th style="padding:8px 12px;text-align:left;color:#888;font-weight:500;border-bottom:2px solid #eee;">Severity</th>
            <th style="padding:8px 12px;text-align:left;color:#888;font-weight:500;border-bottom:2px solid #eee;">Title</th>
          </tr>
        </thead>
        <tbody>${bugRows}</tbody>
      </table>
      ${bugsFound > 5 ? `<p style="font-size:12px;color:#888;margin-top:8px;">...and ${bugsFound - 5} more bugs. View the full report in the dashboard.</p>` : ''}
      ` : '<p style="color:#10b981;font-size:14px;">🎉 No bugs found — all steps passed!</p>'}
    </div>

    <div style="padding:16px 32px;background:#f9f9f9;border-top:1px solid #eee;font-size:12px;color:#aaa;">
      Sent by Autonomous QA Bot · Amazon Nova Hackathon 2026
    </div>
  </div>
</body>
</html>`;

        await transporter.sendMail({
            from: `"QA Bot" <${process.env.EMAIL_USER}>`,
            to: toEmail,
            subject,
            html,
        });

        console.log(`📧 Email notification sent to ${toEmail}`);
        return { sent: true };
    }

    /**
     * Verify SMTP connection (for settings page)
     */
    async verify() {
        if (!this.configured) return { ok: false, reason: 'not_configured' };
        try {
            const transporter = this._getTransporter();
            await transporter.verify();
            return { ok: true };
        } catch (e) {
            return { ok: false, reason: e.message };
        }
    }
}

module.exports = new EmailService();