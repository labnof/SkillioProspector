# Skillio AI Lead Agent

An intelligent lead generation system that identifies Finnish companies investing in data/AI capabilities, scores them based on multiple signals, and delivers prioritized daily reports to your sales team.

## Overview

The Skillio Lead Agent automates the entire lead discovery pipeline:

1. **Multi-Source Data Collection**: Scrapes job boards, career pages, news articles, and uses AI-powered search (Exa) to find companies with data/AI investments
2. **Intelligent Scoring**: AI-powered analysis evaluates hiring signals, technology stack, team growth, and news coverage to generate lead scores (0-100)
3. **Smart Deduplication**: Maintains a 7-day memory to prevent showing the same companies repeatedly  
4. **Multi-Channel Delivery**: Sends formatted reports via email and Slack with company details, justifications, and source links

## Quick Start

### Prerequisites

- Node.js >= 20.9.0
- PostgreSQL database (provided by Replit)
- OpenAI API key
- (Optional) Exa API key for AI-powered search
- (Optional) Slack Bot Token for Slack delivery

### Installation

```bash
# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env and add your API keys
```

### Required Environment Variables

```bash
# Required
OPENAI_API_KEY=your_openai_api_key
LEAD_REPORT_RECIPIENTS=your_email@example.com
DATABASE_URL=postgresql://... # Auto-provided by Replit

# Optional
EXA_API_KEY=your_exa_api_key # For AI-powered search
SLACK_BOT_TOKEN=xoxb-your-slack-token # For Slack delivery
SLACK_CHANNEL=#sales-leads # Slack channel for reports

# Auto-configured
REPLIT_CONNECTORS_HOSTNAME=connectors.replit.com
```

### Running the Application

```bash
# Development mode
npm run dev
# or
mastra dev

# The application starts at http://localhost:5000
# Playground UI: http://localhost:5000/
```

### Testing

Open the **Playground tab** in Replit to:
- Test the lead agent interactively
- Manually trigger the workflow
- Visualize the workflow execution
- Review generated lead reports

## Architecture

### System Components

1. **Web Scraper Tool** (`src/mastra/tools/webScraperTool.ts`)
   - Direct web scraping of job boards and career pages
   - AI-powered search using Exa for intelligent content discovery
   - Extracts job postings, news articles, and company signals

2. **Lead Scoring Tool** (`src/mastra/tools/leadScoringTool.ts`)
   - Analyzes hiring volume, role diversity, technology stack
   - Extracts contact roles from job descriptions
   - Generates 3 bullet-point justifications for each lead
   - Scores leads 0-100 based on investment signals

3. **Deduplication Tool** (`src/mastra/tools/deduplicationTool.ts`)
   - Queries PostgreSQL for companies reported in last N days
   - Filters out duplicates before delivery
   - Stores successfully delivered leads for future checks

4. **Email Delivery Tool** (`src/mastra/tools/emailDeliveryTool.ts`)
   - Sends HTML-formatted reports via Replit Mail
   - Validates recipients using zSmtpMessage schema
   - Stores reported companies in database after successful delivery

5. **Slack Delivery Tool** (`src/mastra/tools/slackDeliveryTool.ts`)
   - Posts rich formatted messages to Slack channels
   - Includes company cards with scores, justifications, and links
   - Uses Slack Web API for reliable delivery

### Workflow Pipeline

```
Cron Trigger (23:05 UTC daily)
    ↓
Step 1: Enhanced Data Collection
    → webScraperTool.execute()
    → AI search + Direct scraping
    → Returns: companies[], newsArticles[], sourceUrls[]
    ↓
Step 2: AI-Powered Lead Scoring
    → leadScoringTool.execute()
    → Analyzes signals, extracts contacts
    → Returns: scored leads with justifications
    ↓
Step 3: Smart Deduplication
    → deduplicationTool.execute()
    → Queries PostgreSQL for recent reports
    → Filters duplicates
    → Returns: filtered leads[]
    ↓
Step 4: Multi-Channel Delivery
    → emailDeliveryTool.execute()
    → slackDeliveryTool.execute() (if configured)
    → Stores delivered leads in database
    → Returns: delivery status
```

### Data Flow

**Input Sources:**
- Job boards (Duunitori, Oikotie, etc.)
- Company career pages
- News/press releases
- AI-powered web search (Exa)

**Signals Extracted:**
- Job posting count and roles
- Technology stack mentions
- News coverage and funding announcements
- LinkedIn activity
- Contact roles from job descriptions

**Output Format:**
- Company name
- Lead score (0-100) and rank
- 3 bullet-point justifications
- Contact role (CTO, Head of Data, etc.)
- Source links (jobs, news, articles)
- Hiring signals (volume, roles, tech stack)

## Configuration

### Schedule

The workflow runs daily at 23:05 UTC. To change the schedule, edit `src/mastra/index.ts`:

```typescript
// Current: 23:05 daily
registerCronWorkflow("5 23 * * *", leadDiscoveryWorkflow);

// Example: 8:00 AM daily
registerCronWorkflow("0 8 * * *", leadDiscoveryWorkflow);
```

### Deduplication Window

Change the lookback period in `src/mastra/workflows/leadDiscoveryWorkflow.ts`:

```typescript
const result = await deduplicationTool.execute({
  context: {
    leads: inputData.scoredLeads,
    daysToCheck: 7, // Change to 3, 14, 30, etc.
  },
  // ...
});
```

### Data Sources

Enable/disable AI search in the workflow:

```typescript
const result = await webScraperTool.execute({
  context: {
    useAISearch: true, // Set to false to disable
    searchQuery: "Your custom search query",
    // ...
  },
});
```

## Deployment

### Replit Deployment (Recommended)

1. Click the **Deploy** button in your Replit workspace
2. Select **Scheduled** deployment type
3. Configure the schedule (already set to 23:05 daily)
4. Deploy!

Your automation will now run automatically every day.

### Google Cloud Platform

For GCP deployment (as per requirements), the application can be containerized and deployed using:

- **Cloud Run**: Serverless container hosting
- **Cloud Scheduler**: Cron trigger management
- **Cloud SQL**: PostgreSQL database
- **BigQuery**: Analytics and reporting
- **GCS**: Log storage

See `ARCHITECTURE.md` for detailed GCP deployment instructions.

## Database Schema

The application uses a single table for deduplication:

```sql
CREATE TABLE reported_companies (
  id SERIAL PRIMARY KEY,
  company_name TEXT NOT NULL,
  report_date DATE NOT NULL,
  score INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(company_name, report_date)
);
```

## Cost Estimation

**Per Daily Run:**
- OpenAI API (GPT-4): ~$0.10-0.50 depending on lead volume
- Exa API (if used): ~$0.10-0.20 per 20 searches
- Replit Mail: Free tier included
- PostgreSQL: Free tier on Replit

**Monthly estimate**: ~$15-30 for typical usage (20-50 leads/day)

## Monitoring & Logs

View logs in the Replit workspace or check the terminal output:

```bash
# Application logs show:
- 🔧 Tool execution status
- 📊 Lead scoring results
- ✅ Successful deliveries
- ❌ Errors and failures
```

## Troubleshooting

**No leads found:**
- Check that EXA_API_KEY is set for AI search
- Verify job board URLs are accessible
- Review logs for scraping errors

**Email not delivered:**
- Verify LEAD_REPORT_RECIPIENTS is set correctly
- Check REPLIT_CONNECTORS_HOSTNAME is configured
- Review email delivery logs for errors

**Duplicates appearing:**
- Check database connection (DATABASE_URL)
- Verify deduplication tool is storing leads
- Review reported_companies table

**Slack not working:**
- Ensure SLACK_BOT_TOKEN is set
- Verify bot has permissions to post in channel
- Check SLACK_CHANNEL is correct (#channel-name)

## Development

### Project Structure

```
src/
├── mastra/
│   ├── agents/
│   │   └── leadAgent.ts           # Main AI agent
│   ├── tools/
│   │   ├── webScraperTool.ts      # Data collection
│   │   ├── leadScoringTool.ts     # AI scoring
│   │   ├── deduplicationTool.ts   # Duplicate filtering
│   │   ├── emailDeliveryTool.ts   # Email reports
│   │   └── slackDeliveryTool.ts   # Slack reports
│   ├── workflows/
│   │   └── leadDiscoveryWorkflow.ts # Main workflow
│   ├── index.ts                    # Mastra config
│   └── inngest.ts                  # Workflow engine config
├── utils/
│   └── replitmail.ts              # Email utilities
└── server/
    └── storage.ts                 # Database config
```

### Adding New Data Sources

1. Edit `src/mastra/tools/webScraperTool.ts`
2. Add new scraping logic in the `execute` function
3. Update the schema to include new data fields
4. Test using the Playground

### Customizing Lead Scoring

Edit `src/mastra/tools/leadScoringTool.ts` to adjust:
- Scoring weights (job volume, role diversity, etc.)
- Technology keywords
- Contact role detection
- Justification generation

## License

Private repository - All rights reserved.

## Support

For issues or questions, contact the development team or file an issue in the repository.

---

**Built with:**
- [Mastra](https://mastra.ai) - AI agent framework
- [Inngest](https://inngest.com) - Durable workflow engine
- [OpenAI](https://openai.com) - AI/LLM provider
- [Exa](https://exa.ai) - AI-powered search
- Replit - Development and hosting platform
