const path = require('path');
const fs = require('fs');

/**
 * PDF Service
 * Generates downloadable bug reports using pdfkit.
 */
class PdfService {
    /**
     * Generate a PDF buffer from a report object
     */
    async generateReportPdf(report) {
        let PDFDocument;
        try {
            PDFDocument = require('pdfkit');
        } catch {
            throw new Error('pdfkit is not installed. Run: npm install pdfkit');
        }

        return new Promise((resolve, reject) => {
            const doc = new PDFDocument({ margin: 50, size: 'A4' });
            const chunks = [];

            doc.on('data', chunk => chunks.push(chunk));
            doc.on('end', () => resolve(Buffer.concat(chunks)));
            doc.on('error', reject);

            const colors = {
                primary: '#6366f1',
                danger: '#ef4444',
                success: '#10b981',
                warning: '#f59e0b',
                text: '#111827',
                muted: '#6b7280',
                border: '#e5e7eb',
                critical: '#ef4444',
                high: '#f97316',
                medium: '#f59e0b',
                low: '#3b82f6',
            };

            const W = 595 - 100; // usable width (A4 minus margins)

            // ─── Header ───────────────────────────────────────────────────────────
            doc.rect(0, 0, 595, 80).fill(colors.primary);

            doc.fillColor('#ffffff')
                .fontSize(22).font('Helvetica-Bold')
                .text('🤖 Autonomous QA Bot', 50, 20);

            doc.fontSize(12).font('Helvetica')
                .text('Bug Report', 50, 48);

            const statusColor = report.status === 'PASSED' ? colors.success : colors.danger;
            doc.roundedRect(440, 22, 100, 32, 6).fill(statusColor);
            doc.fillColor('#ffffff').fontSize(13).font('Helvetica-Bold')
                .text(report.status, 440, 31, { width: 100, align: 'center' });

            doc.y = 100;

            // ─── Meta info ─────────────────────────────────────────────────────────
            doc.fillColor(colors.text).fontSize(11).font('Helvetica-Bold')
                .text('Test Name', 50, doc.y);
            doc.font('Helvetica').fillColor(colors.muted)
                .text(report.testName, 50, doc.y + 2, { width: W });

            doc.moveDown(0.5);
            doc.font('Helvetica-Bold').fillColor(colors.text).text('Target URL');
            doc.font('Helvetica').fillColor(colors.muted).text(report.targetUrl);

            doc.moveDown(0.5);
            doc.font('Helvetica-Bold').fillColor(colors.text).text('Date');
            doc.font('Helvetica').fillColor(colors.muted)
                .text(new Date(report.createdAt).toLocaleString());

            if (report.chaosMode) {
                doc.moveDown(0.5);
                doc.font('Helvetica-Bold').fillColor('#f97316').text('🔥 Chaos Mode was enabled');
            }

            doc.moveDown(1);

            // ─── Summary boxes ─────────────────────────────────────────────────────
            this._sectionHeader(doc, 'Summary', colors);
            doc.moveDown(0.4);

            const metrics = [
                { label: 'Total Steps', value: report.summary.totalSteps, color: colors.text },
                { label: 'Passed', value: report.summary.passed, color: colors.success },
                { label: 'Failed', value: report.summary.failed, color: colors.danger },
                { label: 'Errors', value: report.summary.errors, color: '#f97316' },
                { label: 'Pass Rate', value: `${report.summary.passRate}%`, color: colors.primary },
            ];

            const boxW = 90;
            const startX = 50;
            const boxY = doc.y;

            metrics.forEach((m, i) => {
                const x = startX + i * (boxW + 5);
                doc.roundedRect(x, boxY, boxW, 54, 6).stroke(colors.border);
                doc.fillColor(m.color).fontSize(18).font('Helvetica-Bold')
                    .text(String(m.value), x, boxY + 10, { width: boxW, align: 'center' });
                doc.fillColor(colors.muted).fontSize(9).font('Helvetica')
                    .text(m.label, x, boxY + 34, { width: boxW, align: 'center' });
            });

            doc.y = boxY + 70;

            // ─── Bugs ──────────────────────────────────────────────────────────────
            if (report.bugs && report.bugs.length > 0) {
                doc.moveDown(0.5);
                this._sectionHeader(doc, `Bugs Found (${report.bugs.length})`, colors);
                doc.moveDown(0.4);

                for (const bug of report.bugs) {
                    // Check if we need a new page
                    if (doc.y > 680) doc.addPage();

                    const severityColor = colors[bug.severity] || colors.muted;

                    // Severity badge
                    const badgeW = 60;
                    doc.roundedRect(50, doc.y, badgeW, 18, 4).fill(severityColor);
                    doc.fillColor('#ffffff').fontSize(9).font('Helvetica-Bold')
                        .text(bug.severity.toUpperCase(), 50, doc.y + 4, { width: badgeW, align: 'center' });

                    // Title
                    doc.fillColor(colors.text).fontSize(11).font('Helvetica-Bold')
                        .text(bug.title, 120, doc.y - 14, { width: W - 70 });

                    doc.moveDown(0.3);

                    doc.fillColor(colors.muted).fontSize(10).font('Helvetica')
                        .text(bug.description, 50, doc.y, { width: W });
                    doc.moveDown(0.4);

                    doc.fillColor(colors.text).fontSize(10).font('Helvetica-Bold').text('Expected:');
                    doc.font('Helvetica').fillColor(colors.muted).text(bug.expected, 50, doc.y, { width: W });
                    doc.moveDown(0.3);

                    doc.fillColor(colors.danger).fontSize(10).font('Helvetica-Bold').text('Actual:');
                    doc.font('Helvetica').fillColor(colors.danger).text(bug.actual, 50, doc.y, { width: W });
                    doc.moveDown(0.3);

                    if (bug.stepsToReproduce && bug.stepsToReproduce.length > 0) {
                        doc.fillColor(colors.text).fontSize(10).font('Helvetica-Bold').text('Steps to Reproduce:');
                        doc.moveDown(0.2);
                        bug.stepsToReproduce.forEach(step => {
                            doc.fillColor(colors.muted).fontSize(9).font('Helvetica')
                                .text(`  ${step}`, 50, doc.y, { width: W });
                            doc.moveDown(0.15);
                        });
                    }

                    // Divider
                    doc.moveDown(0.4);
                    doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke(colors.border);
                    doc.moveDown(0.6);
                }
            } else {
                doc.moveDown(0.5);
                this._sectionHeader(doc, 'Bugs Found', colors);
                doc.moveDown(0.4);
                doc.fillColor(colors.success).fontSize(12).font('Helvetica')
                    .text('🎉 No bugs found — all steps passed!', 50, doc.y);
                doc.moveDown(1);
            }

            // ─── Step results ──────────────────────────────────────────────────────
            if (doc.y > 600) doc.addPage();

            doc.moveDown(0.5);
            this._sectionHeader(doc, 'Step-by-Step Results', colors);
            doc.moveDown(0.4);

            const steps = report.steps || [];
            for (const step of steps) {
                if (doc.y > 730) doc.addPage();

                const icon = step.status === 'passed' ? '✓' : step.status === 'failed' ? '✗' : '!';
                const color = step.status === 'passed' ? colors.success :
                    step.status === 'failed' ? colors.danger : '#f97316';

                doc.fillColor(color).fontSize(10).font('Helvetica-Bold')
                    .text(icon, 50, doc.y, { width: 16 });
                doc.fillColor(colors.muted).fontSize(9).font('Helvetica')
                    .text(`#${step.step}`, 68, doc.y - 10, { width: 28 });
                doc.fillColor(colors.text).fontSize(10).font('Helvetica')
                    .text(step.description || '', 100, doc.y - 10, { width: W - 80 });

                doc.moveDown(0.35);
            }

            // ─── Self-healing events ────────────────────────────────────────────────
            if (report.healingEvents && report.healingEvents.length > 0) {
                if (doc.y > 600) doc.addPage();
                doc.moveDown(0.5);
                this._sectionHeader(doc, `Self-Healing Events (${report.healingEvents.length})`, colors);
                doc.moveDown(0.4);

                for (const event of report.healingEvents) {
                    doc.fillColor('#f59e0b').fontSize(10).font('Helvetica-Bold')
                        .text(`Step ${event.step}: ${event.details?.message || 'Selector healed'}`);
                    doc.fillColor(colors.muted).fontSize(9).font('Helvetica')
                        .text(`  ${event.details?.originalSelector || ''} → ${event.details?.healedSelector || ''}`);
                    doc.moveDown(0.4);
                }
            }

            // ─── Footer ────────────────────────────────────────────────────────────
            const pageCount = doc.bufferedPageRange().count;
            for (let i = 0; i < pageCount; i++) {
                doc.switchToPage(i);
                doc.fillColor(colors.muted).fontSize(9).font('Helvetica')
                    .text(
                        `Generated by Autonomous QA Bot · ${new Date().toLocaleDateString()} · Page ${i + 1} of ${pageCount}`,
                        50, 790, { width: W, align: 'center' }
                    );
            }

            doc.end();
        });
    }

    _sectionHeader(doc, title, colors) {
        doc.fillColor(colors.primary).fontSize(13).font('Helvetica-Bold').text(title);
        doc.moveDown(0.1);
        doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke(colors.primary);
    }
}

module.exports = new PdfService();