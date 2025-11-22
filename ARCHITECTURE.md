# Technical Architecture - Skillio AI Lead Agent

## System Overview

The Skillio Lead Agent is a production-grade AI-powered lead generation system built on the Mastra framework with Inngest for durable workflow execution. The system processes public data sources to identify Finnish companies making data/AI investments and delivers prioritized lead reports daily.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        Cron Trigger (00:40 UTC)                 │
└────────────────────────────┬────────────────────────────────────┘
                             │
┌────────────────────────────▼────────────────────────────────────┐
│                   Inngest Workflow Engine                       │
│                    (Durable Execution)                          │
└────────────────────────────┬────────────────────────────────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
┌───────▼──────┐   ┌────────▼────────┐  ┌───────▼────────┐
│ Step 1:      │   │ Step 2:         │  │ Step 3:        │
│ AI-Powered   │──▶│ AI Scoring      │─▶│ Deduplication  │
│ Discovery    │   │ & Ranking       │  │ (PostgreSQL)   │
│ (Exa Search) │   │                 │  │                │
└──────────────┘   └─────────────────┘  └───────┬────────┘
                                                 │
                          ┌──────────────────────┴──────────┐
                          │                                 │
                   ┌──────▼──────┐              ┌──────────▼────────┐
                   │ Email        │              │ Slack             │
                   │ Delivery     │              │ Delivery          │
                   │ (Replit Mail)│              │ (Web API)         │
                   └──────┬───────┘              └──────────┬────────┘
                          │                                 │
                   ┌──────▼─────────────────────────────────▼────────┐
                   │      PostgreSQL Database                        │
                   │   (Store successfully delivered leads)          │
                   └─────────────────────────────────────────────────┘
```

## Technology Stack

### Core Framework
- **Mastra 0.14.1-alpha.0**: AI agent framework providing workflow orchestration, tool management, and agent capabilities
- **Inngest**: Durable workflow execution with automatic retries, suspend/resume, and step memoization
- **TypeScript**: Type-safe development with strict mode enabled
- **Node.js 20+**: ES2022 modules with bundler resolution

### AI/LLM
- **OpenAI GPT-4**: Primary LLM for lead scoring and analysis
- **Vercel AI SDK v4**: Unified interface for LLM providers (compatible with legacy Mastra methods)
- **Exa.js**: AI-powered web search for intelligent content discovery

### Data Collection
- **Cheerio**: HTML parsing and DOM manipulation for web scraping
- **Fetch API**: HTTP requests for data retrieval
- **Exa API**: Neural search for finding relevant companies and news

### Storage
- **PostgreSQL (Neon)**: Primary database for deduplication tracking
- **@mastra/pg**: PostgreSQL storage adapter with connection pooling
- **LibSQL support**: Alternative storage option via @mastra/libsql

### Communication
- **@slack/web-api**: Slack Bot API for rich message delivery
- **Replit Mail**: SMTP service for email delivery with authentication
- **Zod**: Runtime schema validation for all data flows

### Development
- **Prettier**: Code formatting
- **Pino**: Structured JSON logging with multiple log levels
- **TSX**: TypeScript execution for development

## Data Flow Architecture

### 1. Data Collection Layer

**Input Sources:**
```
AI-Powered Discovery (Primary)      Baseline Companies
┌──────────────────────┐            ┌──────────────────┐
│ Exa Neural Search:   │            │ 10 Major Finnish │
│ - 3 Queries:         │            │ Tech Companies:  │
│   1. English         │            │ - Reaktor        │
│   2. Finnish         │            │ - Vincit         │
│   3. Mixed           │            │ - Solita         │
│ - News/PR            │            │ - Futurice       │
│ - Job Postings       │            │ - Wolt           │
│ - Career Pages       │            │ - Supercell, etc.│
└──────────┬───────────┘            └────────┬─────────┘
           │                                 │
           └──────────┬──────────────────────┘
                      │
             ┌────────▼────────┐
             │ Web Scraper     │
             │ Tool            │
             │ - Exa API calls │
             │ - Relevance     │
             │   filtering     │
             │ - Name          │
             │   validation    │
             └────────┬────────┘
                      │
             ┌────────▼────────────────┐
             │ Structured Company Data │
             │ - Job postings          │
             │ - News articles         │
             │ - Source URLs           │
             │ - Career pages          │
             │ - 15-25 leads typical   │
             └─────────────────────────┘
```

**Output Schema:**
```typescript
{
  companies: [
    {
      name: string,
      jobPostings: [{ title, url, description, postedDate }],
      newsArticles: [{ title, url, summary, publishedDate }],
      linkedInPosts: [{ text, url }],
      sourceUrls: string[],
    }
  ],
  totalCompaniesFound: number,
  sourcesUsed: string[]
}
```

### 2. AI Scoring Layer

**Scoring Algorithm:**
```
Base Score (0-100):
├─ Job Volume (0-35 points):       jobCount × 15 (capped at 35)
├─ Role Diversity (0-40 points):   roleTypes.size × 10
├─ Tech Stack (0-15 points):       techCount × 2 (capped at 15)
└─ News Coverage (0-10 points):    newsCount × 5 (capped at 10)

Signals Analyzed:
├─ Hiring Volume: Number of open positions
├─ Role Types: Data Engineer, ML Engineer, Data Scientist, AI Specialist
├─ Technologies: Python, SQL, Spark, Kafka, Airflow, TensorFlow, PyTorch, AWS, GCP, Azure
├─ News Signals: Investment announcements, funding, team growth
└─ Contact Extraction: CTO, Head of Data, Head of AI, Engineering Manager

Output:
├─ Lead Score (0-100)
├─ Rank (1, 2, 3, ...)
├─ 3 Bullet Justifications
├─ Contact Role
└─ All Source Links
```

**Justification Generation:**
```typescript
Priority Order:
1. Job volume signals ("🚀 High hiring volume: 5 data/AI roles open")
2. Role diversity ("🎯 Diverse AI team: Data Engineer, ML Engineer, Data Scientist")
3. Technology stack ("⚙️ Advanced stack: Python, Spark, Airflow, TensorFlow")
4. News/funding ("💰 Recent investment/funding announcement")
5. LinkedIn activity ("💼 Active on LinkedIn: sharing data/AI content")
6. Fallback ("🎓 Opportunity to shape data/AI infrastructure")

Selection: Top 3 most relevant justifications
```

### 3. Deduplication Layer

**Database Schema:**
```sql
CREATE TABLE reported_companies (
  id SERIAL PRIMARY KEY,
  company_name TEXT NOT NULL,
  report_date DATE NOT NULL,
  score INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(company_name, report_date)
);

CREATE INDEX idx_report_date ON reported_companies(report_date);
CREATE INDEX idx_company_name ON reported_companies(company_name);
```

**Deduplication Logic:**
```
1. Calculate cutoff date: today - daysToCheck (default: 7)
2. Query: SELECT DISTINCT company_name FROM reported_companies 
          WHERE report_date >= cutoff_date
3. Filter leads: Remove any lead where company_name IN (recent companies)
4. Re-rank remaining leads (1, 2, 3, ...)
5. Return filtered leads (storage happens AFTER successful delivery)
```

**Storage Strategy:**
- Deduplication tool: Only READS from database
- Email delivery tool: WRITES to database (only after successful send)
- Ensures reported_companies table only contains actually-delivered leads

### 4. Delivery Layer

**Email Delivery (Replit Mail):**
```
1. Validate: zSmtpMessage.safeParse(emailMessage)
2. Send: For each recipient, sendEmail({ to, subject, html, text })
3. Track: Count successful sends vs. failures
4. Store: IF all sends successful, INSERT leads into database
5. Return: { success: boolean, emailsSent: number, error?: string }
```

**Slack Delivery:**
```
1. Authenticate: WebClient(SLACK_BOT_TOKEN)
2. Header: Post summary block with lead count and date
3. Leads: For each lead, post rich formatted block:
   - Company name, score, contact role
   - 3 bullet justifications
   - Hiring signals (volume, roles, tech)
   - Source links (clickable)
4. Footer: Completion message with branding
5. Return: { success: boolean, messagesSent: number }
```

## Models & Algorithms

### 1. Lead Scoring Model

**Type**: Rule-based scoring with weighted signals  
**Inputs**: Job postings, news articles, LinkedIn posts, company data  
**Outputs**: Numerical score (0-100), rank, justifications  

**Scoring Weights:**
```python
score = min(
  (job_count * 15, max=35) +       # 35% weight
  (role_diversity * 10, max=40) +  # 40% weight
  (tech_count * 2, max=15) +       # 15% weight
  (news_count * 5, max=10),        # 10% weight
  100
)
```

**Rationale:**
- Role diversity (40%): Strong indicator of serious AI/data investment
- Job volume (35%): Shows active hiring and team growth
- Tech stack (15%): Indicates technical maturity
- News coverage (10%): Confirms active investment/funding

### 2. Contact Extraction

**Type**: Keyword matching with priority hierarchy  
**Method**: Search job descriptions and news for role indicators

**Priority Order:**
```
1. CTO/Chief Technology Officer → "CTO"
2. Head of Data/Data Director → "Head of Data"
3. Head of AI/AI Director → "Head of AI"
4. Engineering Manager/Tech Lead → "Engineering Manager"
5. Default → "Hiring Manager"
```

### 3. Deduplication Algorithm

**Type**: Time-based window deduplication  
**Method**: PostgreSQL unique constraint + date-based filtering  

**Advantages:**
- Prevents duplicate reports within configurable window
- Allows same company to reappear after window expires
- Handles same-day reruns gracefully (no duplicates)

## Performance Characteristics

### Execution Time

**Typical Daily Run (15-25 companies):**
```
Step 1 (Data Collection):      20-40 seconds
  ├─ Exa AI Search (3 queries): 15-30 seconds
  └─ Baseline companies:        <1 second

Step 2 (Lead Scoring):         3-8 seconds
  └─ Rule-based calculation:   Minimal overhead

Step 3 (Deduplication):        1-2 seconds
  └─ PostgreSQL query:         <100ms
  
Step 4 (Delivery):             5-15 seconds
  ├─ Email (per recipient):    1-2 seconds
  ├─ Slack (all messages):     3-10 seconds
  └─ Database insert:          <1 second

Total: 30-65 seconds per daily run
```

### Scalability

**Horizontal Scaling:**
- Stateless execution allows multiple parallel runs
- Inngest handles concurrency and rate limiting
- Database connection pooling supports multiple workers

**Limits:**
- Exa API: 20 searches/request (expandable)
- OpenAI API: Rate limits apply (tier-based)
- PostgreSQL: 100+ concurrent connections supported
- Email: Replit Mail rate limits (typically 100/hour)

## Cost Analysis

### Per-Request Costs

**AI/Search Services:**
```
OpenAI GPT-4 (scoring):
  - Input: ~500 tokens per company
  - Output: ~200 tokens per company
  - Cost: $0.01-0.02 per company
  - Daily (30 companies): $0.30-0.60

Exa API (search):
  - Cost: $0.01 per search
  - Searches per run: 20
  - Daily cost: $0.20

Total AI costs/day: $0.50-0.80
```

**Infrastructure:**
```
PostgreSQL (Replit):     Free tier (500MB)
Replit Mail:             Free tier (100 emails/day)
Slack API:               Free
Deployment (Scheduled):  Replit credits apply

Infrastructure/day:      $0.00 (free tier)
```

**Monthly Estimate:**
```
AI Services:  $15-25/month (30 companies/day)
Replit Core:  $20/month (included with membership)
Total:        $35-45/month
```

### Cost Optimization

1. **Reduce AI calls**: Cache scoring results, batch requests
2. **Limit search scope**: Target specific domains, reduce search count
3. **Optimize deduplication**: Extend window to reduce processing frequency
4. **Use cheaper models**: Switch to GPT-3.5 for scoring (50% cost reduction)

## Security & Compliance

### Data Privacy (GDPR)

**Principles:**
- Only processes publicly available data
- No personal data storage (company names and roles only)
- No user tracking or profiling
- Data retention: 7 days (configurable)

**Compliance Measures:**
- Source attribution for all data
- Respect robots.txt and terms of service
- Rate limiting to avoid abuse
- No scraping of protected content

### API Key Management

**Storage:**
- Environment variables (never committed to code)
- Replit Secrets for production
- Separate development/production keys

**Access Control:**
- PostgreSQL: Role-based access
- Slack: Bot tokens with minimal permissions
- Email: Authenticated SMTP only

## Deployment Strategies

### Replit (Current)

**Deployment Type**: Scheduled  
**Configuration**:
```yaml
type: scheduled
schedule: "40 0 * * *"  # 00:40 UTC daily (12:40 AM)
timeout: 11 hours
resources:
  cpu: 1vCPU
  memory: 2GiB
```

**Advantages:**
- Zero-config deployment
- Automatic scaling
- Built-in monitoring
- Cost-effective for scheduled jobs

### Google Cloud Platform (Future)

**Recommended Architecture:**
```
┌─────────────────┐
│ Cloud Scheduler │ (Cron trigger)
└────────┬────────┘
         │
┌────────▼────────┐
│   Cloud Run     │ (Serverless containers)
│  - Mastra app   │
│  - Auto-scale   │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
┌───▼──┐  ┌──▼────┐
│Cloud │  │ Cloud │
│ SQL  │  │ Secret│
│(PG)  │  │Manager│
└──────┘  └───────┘
```

**Setup:**
```bash
# 1. Containerize
docker build -t gcr.io/PROJECT_ID/skillio-agent .
docker push gcr.io/PROJECT_ID/skillio-agent

# 2. Deploy to Cloud Run
gcloud run deploy skillio-agent \
  --image gcr.io/PROJECT_ID/skillio-agent \
  --platform managed \
  --region europe-north1 \
  --set-env-vars="DATABASE_URL=..."

# 3. Set up Cloud Scheduler
gcloud scheduler jobs create http skillio-daily \
  --schedule="5 23 * * *" \
  --uri="https://skillio-agent-XXX.run.app/api/trigger" \
  --http-method=POST
```

**Cost Estimate (GCP):**
- Cloud Run: ~$5-10/month (minimal usage)
- Cloud SQL: ~$10-20/month (small instance)
- Cloud Scheduler: $0.10/month (1 job)
- Total: ~$15-30/month

## Monitoring & Observability

### Logging

**Log Levels:**
```
DEBUG: Detailed execution flow, parameter values
INFO:  Major steps, tool execution, results
WARN:  Non-fatal errors, skipped items
ERROR: Failures, exceptions, critical issues
```

**Example Logs:**
```json
{
  "level": "info",
  "time": "2025-11-21T23:05:00.000Z",
  "msg": "🔧 [webScraperTool] Starting execution",
  "sourceCount": 3,
  "useAISearch": true
}
```

### Metrics

**Tracked Metrics:**
- Companies discovered per run
- Lead scores (distribution)
- Duplicate rate (%)
- Email delivery success rate
- Execution time per step
- Error rate

**Future Integration:**
- Google Cloud Logging
- BigQuery for analytics
- Grafana dashboards

## Future Enhancements

### Phase 1 (1-3 months)
- [ ] PRH/Asiakastieto integration (Finnish company registry)
- [ ] Multi-language support (Swedish, English)
- [ ] Custom scoring weights per user
- [ ] Email template customization

### Phase 2 (3-6 months)
- [ ] Machine learning-based scoring
- [ ] Predictive lead quality scores
- [ ] Historical trend analysis
- [ ] CRM integration (Salesforce, HubSpot)

### Phase 3 (6-12 months)
- [ ] Real-time notifications (webhooks)
- [ ] Interactive web dashboard
- [ ] Multi-tenant support
- [ ] Advanced analytics and reporting

## References

- [Mastra Documentation](https://mastra.ai/docs)
- [Inngest Documentation](https://inngest.com/docs)
- [Exa API Documentation](https://docs.exa.ai)
- [OpenAI API Documentation](https://platform.openai.com/docs)
- [Replit Deployment Guide](https://docs.replit.com)

---

**Version**: 1.0.0  
**Last Updated**: November 21, 2025  
**Authors**: Development Team
