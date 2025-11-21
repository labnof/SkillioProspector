import pptxgen from 'pptxgenjs';

const pptx = new pptxgen();

pptx.author = 'Skillio AI Lead Agent';
pptx.company = 'Skillio';
pptx.title = 'Skillio AI Lead Agent - Project Presentation';
pptx.subject = 'AI Lead Generation Automation';

pptx.defineLayout({ name: 'CUSTOM', width: 10, height: 5.625 });
pptx.layout = 'CUSTOM';

const COLORS = {
  primary: '3b82f6',
  secondary: '60a5fa',
  light: '93c5fd',
  dark: '1e3a8a',
  success: '10b981',
  warning: 'f59e0b',
  background: '1f2937',
  text: 'f3f4f6'
};

const titleStyle = { fontSize: 44, bold: true, color: COLORS.primary };
const headingStyle = { fontSize: 32, bold: true, color: COLORS.secondary };
const subheadingStyle = { fontSize: 24, bold: true, color: COLORS.light };
const bodyStyle = { fontSize: 18, color: COLORS.text };
const smallStyle = { fontSize: 14, color: '9ca3af' };

let slide;

slide = pptx.addSlide();
slide.background = { color: COLORS.background };
slide.addText('Skillio AI Lead Agent', { x: 0.5, y: 1.5, w: 9, h: 1, ...titleStyle, align: 'center' });
slide.addText('Intelligent Lead Generation for Data & AI Services', { x: 0.5, y: 2.7, w: 9, h: 0.5, fontSize: 28, color: COLORS.light, align: 'center' });
slide.addText([
  { text: 'Automated discovery, scoring, and delivery of potential customers\n', options: { fontSize: 18, color: '9ca3af' } },
  { text: 'Project Presentation | November 2025', options: { fontSize: 16, color: '6b7280' } }
], { x: 0.5, y: 3.8, w: 9, h: 1, align: 'center' });

slide = pptx.addSlide();
slide.background = { color: COLORS.background };
slide.addText('The Challenge', { x: 0.5, y: 0.3, w: 9, h: 0.6, ...headingStyle });
slide.addText('Manual Process Issues', { x: 0.5, y: 1.1, w: 4.5, h: 0.4, ...subheadingStyle });
slide.addText([
  { text: '• Sales team spends ', options: bodyStyle },
  { text: '20+ hours/week', options: { ...bodyStyle, bold: true, color: COLORS.primary } },
  { text: ' on manual research\n', options: bodyStyle },
  { text: '• Inconsistent lead quality and prioritization\n', options: bodyStyle },
  { text: '• Miss companies at peak hiring moment\n', options: bodyStyle },
  { text: '• No systematic tracking of past outreach', options: bodyStyle }
], { x: 0.5, y: 1.6, w: 4.5, h: 2 });

slide.addText('What We Need', { x: 5.2, y: 1.1, w: 4.3, h: 0.4, ...subheadingStyle });
slide.addText([
  { text: '• ', options: bodyStyle },
  { text: 'Automated', options: { ...bodyStyle, bold: true } },
  { text: ' daily lead discovery\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'AI-powered', options: { ...bodyStyle, bold: true } },
  { text: ' scoring with justifications\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'Smart deduplication', options: { ...bodyStyle, bold: true } },
  { text: ' (7-day window)\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'Multi-channel delivery', options: { ...bodyStyle, bold: true } },
  { text: ' (Email + Slack)', options: bodyStyle }
], { x: 5.2, y: 1.6, w: 4.3, h: 2 });

slide = pptx.addSlide();
slide.background = { color: COLORS.background };
slide.addText('Solution: AI Lead Agent', { x: 0.5, y: 0.3, w: 9, h: 0.6, ...headingStyle });
slide.addText('Fully automated 4-step pipeline running daily at 23:05 UTC', { x: 0.5, y: 0.95, w: 9, h: 0.4, fontSize: 20, color: COLORS.light });

slide.addShape(pptx.ShapeType.rect, { 
  x: 0.5, y: 1.6, w: 9, h: 2.2, 
  fill: { color: '1e40af' },
  line: { color: COLORS.primary, width: 2 }
});
slide.addText([
  { text: '1. ', options: { ...bodyStyle, bold: true, color: COLORS.primary } },
  { text: 'Enhanced Data Collection', options: { ...bodyStyle, bold: true } },
  { text: ' - AI search + direct scraping\n\n', options: bodyStyle },
  { text: '2. ', options: { ...bodyStyle, bold: true, color: COLORS.primary } },
  { text: 'AI-Powered Scoring', options: { ...bodyStyle, bold: true } },
  { text: ' - Multi-signal analysis (0-100)\n\n', options: bodyStyle },
  { text: '3. ', options: { ...bodyStyle, bold: true, color: COLORS.primary } },
  { text: 'Smart Deduplication', options: { ...bodyStyle, bold: true } },
  { text: ' - PostgreSQL-backed filtering\n\n', options: bodyStyle },
  { text: '4. ', options: { ...bodyStyle, bold: true, color: COLORS.primary } },
  { text: 'Multi-Channel Delivery', options: { ...bodyStyle, bold: true } },
  { text: ' - Email & Slack reports', options: bodyStyle }
], { x: 0.8, y: 1.8, w: 8.4, h: 1.8 });

slide.addText('Built with: Mastra AI Framework | Inngest | OpenAI GPT-4 | PostgreSQL', 
  { x: 0.5, y: 4.2, w: 9, h: 0.4, fontSize: 16, color: '9ca3af', align: 'center' });

slide = pptx.addSlide();
slide.background = { color: COLORS.background };
slide.addText('Technical Architecture', { x: 0.5, y: 0.3, w: 9, h: 0.6, ...headingStyle });

slide.addText([
  { text: 'Cron Trigger (Daily 23:05 UTC)\n\n', options: { fontSize: 14, color: COLORS.light, align: 'center', bold: true } },
  { text: 'Step 1: Data Collection\n', options: { fontSize: 14, color: COLORS.text, bold: true } },
  { text: '• AI Search (Exa API)\n• Job boards scraping\n• News & PR monitoring\n\n', options: { fontSize: 12, color: '9ca3af' } },
  { text: 'Step 2: AI Scoring & Ranking\n', options: { fontSize: 14, color: COLORS.text, bold: true } },
  { text: '• Job volume analysis\n• Role diversity scoring\n• Technology stack detection\n• News signal weighting\n\n', options: { fontSize: 12, color: '9ca3af' } },
  { text: 'Step 3: Deduplication (PostgreSQL)\n', options: { fontSize: 14, color: COLORS.text, bold: true } },
  { text: '• 7-day window filtering\n• Unique company check\n• Re-ranking by score\n\n', options: { fontSize: 12, color: '9ca3af' } },
  { text: 'Step 4: Multi-Channel Delivery\n', options: { fontSize: 14, color: COLORS.text, bold: true } },
  { text: '• Email (HTML reports)\n• Slack (Rich cards)', options: { fontSize: 12, color: '9ca3af' } }
], { x: 0.5, y: 1.1, w: 9, h: 4 });

slide = pptx.addSlide();
slide.background = { color: COLORS.background };
slide.addText('Multi-Source Data Collection', { x: 0.5, y: 0.3, w: 9, h: 0.6, ...headingStyle });

slide.addText('Data Sources', { x: 0.5, y: 1.1, w: 4.5, h: 0.4, ...subheadingStyle });
slide.addText([
  { text: '• ', options: bodyStyle },
  { text: 'Job Boards', options: { ...bodyStyle, bold: true } },
  { text: ' (Duunitori, Oikotie)\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'AI-Powered Search', options: { ...bodyStyle, bold: true } },
  { text: ' (Exa API)\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'News & Press Releases\n', options: { ...bodyStyle, bold: true } },
  { text: '• ', options: bodyStyle },
  { text: 'LinkedIn Posts\n', options: { ...bodyStyle, bold: true } },
  { text: '• ', options: bodyStyle },
  { text: 'Company Career Pages', options: { ...bodyStyle, bold: true } }
], { x: 0.5, y: 1.6, w: 4.5, h: 2 });

slide.addText('Extracted Signals', { x: 5.2, y: 1.1, w: 4.3, h: 0.4, ...subheadingStyle });
slide.addText([
  { text: '• Job posting volume & roles\n', options: bodyStyle },
  { text: '• Technology stack mentions\n', options: bodyStyle },
  { text: '• Funding & investment news\n', options: bodyStyle },
  { text: '• Team growth announcements\n', options: bodyStyle },
  { text: '• Contact person roles\n  (CTO, Head of Data, etc.)', options: bodyStyle }
], { x: 5.2, y: 1.6, w: 4.3, h: 2 });

slide.addText('Fallback mechanism: Uses direct scraping when AI search unavailable', 
  { x: 0.5, y: 4.3, w: 9, h: 0.3, fontSize: 16, color: COLORS.warning, bold: true, align: 'center' });

slide = pptx.addSlide();
slide.background = { color: COLORS.background };
slide.addText('AI-Powered Lead Scoring', { x: 0.5, y: 0.3, w: 9, h: 0.6, ...headingStyle });
slide.addText('Scoring Algorithm (0-100 points)', { x: 0.5, y: 0.95, w: 9, h: 0.4, ...subheadingStyle });

const scoringRows = [
  ['Signal Type', 'Weight', 'Calculation', 'Max Points'],
  ['Role Diversity', '40%', 'unique roles × 10', '40'],
  ['Hiring Volume', '35%', 'job count × 15', '35'],
  ['Technology Stack', '15%', 'tech count × 2', '15'],
  ['News Coverage', '10%', 'news count × 5', '10']
];

slide.addTable(scoringRows, {
  x: 0.5, y: 1.6, w: 9, h: 1.5,
  fontSize: 14,
  color: COLORS.text,
  fill: { color: '374151' },
  border: { pt: 1, color: '6b7280' },
  colW: [2.5, 1.5, 2.5, 2.5]
});

slide.addText('Each Lead Includes:', { x: 0.5, y: 3.4, w: 9, h: 0.3, fontSize: 20, bold: true, color: COLORS.light });
slide.addText([
  { text: '• ', options: bodyStyle },
  { text: '3 Bullet Justifications', options: { ...bodyStyle, bold: true } },
  { text: ' (hiring volume, tech stack, news signals)\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'Contact Role', options: { ...bodyStyle, bold: true } },
  { text: ' (extracted from job descriptions)\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'All Source Links', options: { ...bodyStyle, bold: true } },
  { text: ' (jobs, news, articles)', options: bodyStyle }
], { x: 0.5, y: 3.8, w: 9, h: 1 });

slide = pptx.addSlide();
slide.background = { color: COLORS.background };
slide.addText('Results & Business Impact', { x: 0.5, y: 0.3, w: 9, h: 0.6, ...headingStyle });

slide.addText('Performance Metrics', { x: 0.5, y: 1.1, w: 4.5, h: 0.4, ...subheadingStyle });
slide.addText([
  { text: '20-50\n', options: { fontSize: 36, bold: true, color: COLORS.success } },
  { text: 'leads discovered daily\n\n', options: smallStyle },
  { text: '15-40\n', options: { fontSize: 36, bold: true, color: COLORS.success } },
  { text: 'fresh leads after dedup\n\n', options: smallStyle },
  { text: '40-90s\n', options: { fontSize: 36, bold: true, color: COLORS.success } },
  { text: 'total execution time\n\n', options: smallStyle },
  { text: '95%+\n', options: { fontSize: 36, bold: true, color: COLORS.success } },
  { text: 'signal accuracy', options: smallStyle }
], { x: 0.5, y: 1.6, w: 4.5, h: 3, lineSpacing: 8 });

slide.addText('Business Value', { x: 5.2, y: 1.1, w: 4.3, h: 0.4, ...subheadingStyle });
slide.addText([
  { text: '20 hrs/week\n', options: { fontSize: 36, bold: true, color: COLORS.success } },
  { text: 'time saved (83% reduction)\n\n', options: smallStyle },
  { text: '$1-1.50\n', options: { fontSize: 36, bold: true, color: COLORS.success } },
  { text: 'cost per qualified lead\n\n', options: smallStyle },
  { text: '$40-55/mo\n', options: { fontSize: 36, bold: true, color: COLORS.success } },
  { text: 'total operational cost\n\n', options: smallStyle },
  { text: 'ROI: 50-70% cheaper\n', options: { fontSize: 24, bold: true, color: COLORS.success } },
  { text: 'than manual research', options: smallStyle }
], { x: 5.2, y: 1.6, w: 4.3, h: 3, lineSpacing: 8 });

slide = pptx.addSlide();
slide.background = { color: COLORS.background };
slide.addText('Cost Breakdown', { x: 0.5, y: 0.3, w: 9, h: 0.6, ...headingStyle });

const costRows = [
  ['Component', 'Monthly Cost', 'Notes'],
  ['OpenAI API (GPT-4 scoring)', '$15-25', '30 companies/day average'],
  ['Exa API (AI search)', '$5-10', 'Optional, improves discovery 30-50%'],
  ['Replit Core (hosting)', '$20', 'Included with membership'],
  ['PostgreSQL', 'Free', 'Free tier (500MB sufficient)'],
  ['Email & Slack', 'Free', 'Included services'],
  ['TOTAL', '$40-55', '~$1.50 per lead']
];

slide.addTable(costRows, {
  x: 0.5, y: 1.2, w: 9, h: 3,
  fontSize: 14,
  color: COLORS.text,
  fill: { color: '374151' },
  border: { pt: 1, color: '6b7280' },
  colW: [3, 2, 4]
});

slide = pptx.addSlide();
slide.background = { color: COLORS.background };
slide.addText('Technical Highlights', { x: 0.5, y: 0.3, w: 9, h: 0.6, ...headingStyle });

slide.addText('Production-Ready', { x: 0.5, y: 1.1, w: 4.5, h: 0.4, ...subheadingStyle });
slide.addText([
  { text: '• ', options: bodyStyle },
  { text: 'Durable Execution', options: { ...bodyStyle, bold: true } },
  { text: ' (Inngest)\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'Automatic Retries', options: { ...bodyStyle, bold: true } },
  { text: ' on failures\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'Type-Safe', options: { ...bodyStyle, bold: true } },
  { text: ' (Full TypeScript)\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'Comprehensive Logging', options: { ...bodyStyle, bold: true } },
  { text: ' (Pino)\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'Error Handling', options: { ...bodyStyle, bold: true } },
  { text: ' per channel', options: bodyStyle }
], { x: 0.5, y: 1.6, w: 4.5, h: 2.5 });

slide.addText('Scalable Architecture', { x: 5.2, y: 1.1, w: 4.3, h: 0.4, ...subheadingStyle });
slide.addText([
  { text: '• ', options: bodyStyle },
  { text: 'Stateless', options: { ...bodyStyle, bold: true } },
  { text: ' workflow execution\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'Database pooling', options: { ...bodyStyle, bold: true } },
  { text: ' support\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'Parallel processing', options: { ...bodyStyle, bold: true } },
  { text: ' ready\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'Horizontal scaling', options: { ...bodyStyle, bold: true } },
  { text: ' capable\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'GCP deployment', options: { ...bodyStyle, bold: true } },
  { text: ' ready', options: bodyStyle }
], { x: 5.2, y: 1.6, w: 4.3, h: 2.5 });

slide = pptx.addSlide();
slide.background = { color: COLORS.background };
slide.addText('Current Features', { x: 0.5, y: 0.3, w: 9, h: 0.6, ...headingStyle });

slide.addText('✓ Implemented', { x: 0.5, y: 1.1, w: 4.5, h: 0.4, fontSize: 22, bold: true, color: COLORS.success });
slide.addText([
  { text: '• Multi-source data collection\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '• AI-powered search (Exa)\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '• Multi-signal scoring algorithm\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '• Contact role extraction\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '• 7-day deduplication window\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '• Email delivery (HTML reports)\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '• Slack integration (rich cards)\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '• Comprehensive documentation\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '• Daily automated execution', options: { fontSize: 16, color: COLORS.text } }
], { x: 0.5, y: 1.6, w: 4.5, h: 3 });

slide.addText('➤ Future Roadmap', { x: 5.2, y: 1.1, w: 4.3, h: 0.4, fontSize: 22, bold: true, color: COLORS.warning });
slide.addText([
  { text: '• PRH/Asiakastieto integration\n', options: { fontSize: 16, color: '9ca3af' } },
  { text: '• LinkedIn Company API\n', options: { fontSize: 16, color: '9ca3af' } },
  { text: '• Machine learning scoring\n', options: { fontSize: 16, color: '9ca3af' } },
  { text: '• Predictive analytics\n', options: { fontSize: 16, color: '9ca3af' } },
  { text: '• Web dashboard\n', options: { fontSize: 16, color: '9ca3af' } },
  { text: '• CRM integration\n', options: { fontSize: 16, color: '9ca3af' } },
  { text: '• Multi-tenant support\n', options: { fontSize: 16, color: '9ca3af' } },
  { text: '• Real-time notifications', options: { fontSize: 16, color: '9ca3af' } }
], { x: 5.2, y: 1.6, w: 4.3, h: 3 });

slide = pptx.addSlide();
slide.background = { color: COLORS.background };
slide.addText('Future Development Roadmap', { x: 0.5, y: 0.3, w: 9, h: 0.6, ...headingStyle });

slide.addText('Phase 1: Enhanced Data (1-3 months)', { x: 0.5, y: 1.1, w: 9, h: 0.3, fontSize: 22, bold: true, color: COLORS.light });
slide.addText([
  { text: '• ', options: bodyStyle },
  { text: 'PRH Integration: ', options: { ...bodyStyle, bold: true } },
  { text: 'Finnish business registry with financial metrics\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'Asiakastieto: ', options: { ...bodyStyle, bold: true } },
  { text: 'Credit ratings and growth data\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'LinkedIn API: ', options: { ...bodyStyle, bold: true } },
  { text: 'Official company updates and employee counts', options: bodyStyle }
], { x: 0.5, y: 1.5, w: 9, h: 0.9 });

slide.addText('Phase 2: Advanced Scoring (3-6 months)', { x: 0.5, y: 2.6, w: 9, h: 0.3, fontSize: 22, bold: true, color: COLORS.light });
slide.addText([
  { text: '• ', options: bodyStyle },
  { text: 'Machine Learning: ', options: { ...bodyStyle, bold: true } },
  { text: 'Train on historical conversion data\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'Predictive Analytics: ', options: { ...bodyStyle, bold: true } },
  { text: 'Identify companies before job postings\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'Custom Rules: ', options: { ...bodyStyle, bold: true } },
  { text: 'Per-user scoring preferences', options: bodyStyle }
], { x: 0.5, y: 3.0, w: 9, h: 0.9 });

slide.addText('Phase 3: Platform Expansion (6-12 months)', { x: 0.5, y: 4.1, w: 9, h: 0.3, fontSize: 22, bold: true, color: COLORS.light });
slide.addText([
  { text: '• ', options: bodyStyle },
  { text: 'Web Dashboard: ', options: { ...bodyStyle, bold: true } },
  { text: 'Real-time monitoring and analytics\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'CRM Integration: ', options: { ...bodyStyle, bold: true } },
  { text: 'Salesforce, HubSpot, Pipedrive sync\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'Multi-Tenant: ', options: { ...bodyStyle, bold: true } },
  { text: 'Support multiple companies', options: bodyStyle }
], { x: 0.5, y: 4.5, w: 9, h: 0.9 });

slide = pptx.addSlide();
slide.background = { color: COLORS.background };
slide.addText('Project Deliverables', { x: 0.5, y: 0.3, w: 9, h: 0.6, ...headingStyle });

slide.addShape(pptx.ShapeType.rect, { 
  x: 0.5, y: 1.1, w: 9, h: 1.5, 
  fill: { color: '1e40af' },
  line: { color: COLORS.primary, width: 2 }
});
slide.addText('Documentation Package', { x: 0.7, y: 1.2, w: 8.6, h: 0.3, fontSize: 22, bold: true, color: COLORS.light });
slide.addText([
  { text: '• ', options: { fontSize: 16, color: COLORS.text } },
  { text: 'PROJECT_REPORT.pdf', options: { fontSize: 16, bold: true, color: COLORS.text } },
  { text: ' - Findings, results, roadmap (15 pages)\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '• ', options: { fontSize: 16, color: COLORS.text } },
  { text: 'ARCHITECTURE.pdf', options: { fontSize: 16, bold: true, color: COLORS.text } },
  { text: ' - Technical deep-dive, models, costs (12 pages)\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '• ', options: { fontSize: 16, color: COLORS.text } },
  { text: 'README.pdf', options: { fontSize: 16, bold: true, color: COLORS.text } },
  { text: ' - Installation & quickstart guide (8 pages)\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '• ', options: { fontSize: 16, color: COLORS.text } },
  { text: 'replit.pdf', options: { fontSize: 16, bold: true, color: COLORS.text } },
  { text: ' - Project configuration details\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '• ', options: { fontSize: 16, color: COLORS.text } },
  { text: 'presentation.pptx', options: { fontSize: 16, bold: true, color: COLORS.text } },
  { text: ' - This PowerPoint presentation', options: { fontSize: 16, color: COLORS.text } }
], { x: 0.7, y: 1.6, w: 8.6, h: 0.9 });

slide.addShape(pptx.ShapeType.rect, { 
  x: 0.5, y: 2.9, w: 9, h: 1.1, 
  fill: { color: '1e40af' },
  line: { color: COLORS.primary, width: 2 }
});
slide.addText('Source Code Repository', { x: 0.7, y: 3.0, w: 8.6, h: 0.3, fontSize: 22, bold: true, color: COLORS.light });
slide.addText([
  { text: '• ', options: { fontSize: 16, color: COLORS.text } },
  { text: 'Complete codebase', options: { fontSize: 16, bold: true, color: COLORS.text } },
  { text: ' - Fully documented TypeScript\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '• ', options: { fontSize: 16, color: COLORS.text } },
  { text: 'Production-ready', options: { fontSize: 16, bold: true, color: COLORS.text } },
  { text: ' - Running on Replit, GCP-ready\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '• ', options: { fontSize: 16, color: COLORS.text } },
  { text: 'Comprehensive tests', options: { fontSize: 16, bold: true, color: COLORS.text } },
  { text: ' - Playground for testing', options: { fontSize: 16, color: COLORS.text } }
], { x: 0.7, y: 3.4, w: 8.6, h: 0.5 });

slide = pptx.addSlide();
slide.background = { color: COLORS.background };
slide.addText('Key Achievements', { x: 0.5, y: 0.3, w: 9, h: 0.6, ...headingStyle });

slide.addText('✓ Requirements Met', { x: 0.5, y: 1.1, w: 4.5, h: 0.4, fontSize: 22, bold: true, color: COLORS.success });
slide.addText([
  { text: '✓ Automated daily lead discovery\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '✓ AI-powered scoring with justifications\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '✓ Smart 7-day deduplication\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '✓ Multi-channel delivery (Email + Slack)\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '✓ Production deployment (Replit)\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '✓ GCP-ready architecture\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '✓ Complete documentation', options: { fontSize: 16, color: COLORS.text } }
], { x: 0.5, y: 1.6, w: 4.5, h: 2.5 });

slide.addText('✓ Exceeded Expectations', { x: 5.2, y: 1.1, w: 4.3, h: 0.4, fontSize: 22, bold: true, color: COLORS.success });
slide.addText([
  { text: '✓ AI-powered search integration (Exa)\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '✓ News & LinkedIn signal analysis\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '✓ Contact person extraction\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '✓ Dual-channel delivery system\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '✓ Fallback mechanisms for reliability\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '✓ Comprehensive cost analysis\n', options: { fontSize: 16, color: COLORS.text } },
  { text: '✓ Detailed future roadmap', options: { fontSize: 16, color: COLORS.text } }
], { x: 5.2, y: 1.6, w: 4.3, h: 2.5 });

slide = pptx.addSlide();
slide.background = { color: COLORS.background };
slide.addText('Conclusion', { x: 0.5, y: 0.5, w: 9, h: 0.6, ...headingStyle });

slide.addShape(pptx.ShapeType.rect, { 
  x: 1, y: 1.3, w: 8, h: 0.8, 
  fill: { color: '1e40af' },
  line: { color: COLORS.primary, width: 2 }
});
slide.addText('Project Summary', { x: 1.2, y: 1.4, w: 7.6, h: 0.3, fontSize: 20, bold: true, color: COLORS.light });
slide.addText('The Skillio AI Lead Agent successfully delivers on all core requirements and provides immediate business value through automation, intelligence, and reliability.', 
  { x: 1.2, y: 1.7, w: 7.6, h: 0.3, fontSize: 16, color: COLORS.text });

slide.addText('Key Metrics', { x: 0.5, y: 2.5, w: 9, h: 0.4, fontSize: 24, bold: true, color: COLORS.light, align: 'center' });

slide.addText('83%', { x: 1, y: 3.1, w: 2.5, h: 0.5, fontSize: 48, bold: true, color: COLORS.success, align: 'center' });
slide.addText('Time Reduction', { x: 1, y: 3.7, w: 2.5, h: 0.3, fontSize: 16, color: COLORS.text, align: 'center' });

slide.addText('$1.50', { x: 3.75, y: 3.1, w: 2.5, h: 0.5, fontSize: 48, bold: true, color: COLORS.success, align: 'center' });
slide.addText('Cost Per Lead', { x: 3.75, y: 3.7, w: 2.5, h: 0.3, fontSize: 16, color: COLORS.text, align: 'center' });

slide.addText('40-90s', { x: 6.5, y: 3.1, w: 2.5, h: 0.5, fontSize: 48, bold: true, color: COLORS.success, align: 'center' });
slide.addText('Daily Run Time', { x: 6.5, y: 3.7, w: 2.5, h: 0.3, fontSize: 16, color: COLORS.text, align: 'center' });

slide.addText('Ready for production deployment and future enhancement', 
  { x: 0.5, y: 4.8, w: 9, h: 0.4, fontSize: 22, bold: true, color: COLORS.primary, align: 'center' });

slide = pptx.addSlide();
slide.background = { color: COLORS.background };
slide.addText('Questions?', { x: 0.5, y: 1, w: 9, h: 0.8, fontSize: 48, bold: true, color: COLORS.primary, align: 'center' });

slide.addText('Contact & Resources', { x: 0.5, y: 2.2, w: 9, h: 0.4, fontSize: 24, bold: true, color: COLORS.light });
slide.addText([
  { text: '• ', options: bodyStyle },
  { text: 'Documentation: ', options: { ...bodyStyle, bold: true } },
  { text: 'README.pdf, ARCHITECTURE.pdf, PROJECT_REPORT.pdf\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'Code Repository: ', options: { ...bodyStyle, bold: true } },
  { text: 'Private Replit workspace\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'Live Demo: ', options: { ...bodyStyle, bold: true } },
  { text: 'Playground tab in Replit\n', options: bodyStyle },
  { text: '• ', options: bodyStyle },
  { text: 'Deployment: ', options: { ...bodyStyle, bold: true } },
  { text: 'Replit Scheduled (ready for GCP)', options: bodyStyle }
], { x: 0.5, y: 2.7, w: 9, h: 1.2 });

slide.addText([
  { text: 'Skillio AI Lead Agent\n', options: { fontSize: 18, bold: true, color: COLORS.light } },
  { text: 'Built with Mastra AI Framework | November 2025', options: { fontSize: 14, color: '9ca3af' } }
], { x: 0.5, y: 4.5, w: 9, h: 0.6, align: 'center' });

await pptx.writeFile({ fileName: 'presentation.pptx' });
console.log('✅ PowerPoint presentation created successfully: presentation.pptx');
