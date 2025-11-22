# Overview

This is a Mastra-based AI lead generation agent built for Skillio, a company that helps organizations build data and AI capacity. The application identifies potential customer companies from public data sources, scores and prioritizes leads based on signals like job postings and news, and delivers actionable intelligence to the sales team via Slack or email.

The system runs daily at 00:40 UTC (12:40 AM) and processes public information to identify Finnish companies making data/AI investments. It uses AI-powered search (Exa API) to discover companies from job postings, news, and announcements, plus a curated list of major Finnish tech companies as baseline.

## Recent Changes (Nov 22, 2025)
- **Enhanced Lead Discovery**: Upgraded to AI-powered search using Exa API for more reliable lead discovery
- **Removed Direct Scraping**: Eliminated Puppeteer/web scraping (unreliable in Replit environment) in favor of intelligent AI search
- **Finnish Language Support**: Added Finnish keywords (data-insinööri, koneoppiminen, tekoäly) for better local coverage
- **Baseline Companies**: Added 10 major Finnish tech companies (Reaktor, Vincit, Solita, Futurice, Wolt, Supercell, Rovio, Nokia, Neste, Nordea) as guaranteed leads
- **Multi-Query Search**: Uses 3 targeted search queries (English, Finnish, mixed) to maximize relevant company discovery
- **Company Name Validation**: Enhanced validation to reject generic/invalid company names from URL slugs
- **Rate Limiting**: Added proper delays between API calls to avoid rate limits

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Core Framework
- **Mastra Framework**: TypeScript-based AI agent framework providing agents, workflows, tools, and memory management
- **Inngest Integration**: Provides durable workflow execution with automatic retry, suspend/resume capabilities, and step memoization for production reliability
- **Node.js Runtime**: ES2022 modules with TypeScript, requires Node.js >=20.9.0

## Agent Architecture
- **Lead Discovery Agent**: Main agent (`leadAgent`) responsible for analyzing public data to identify potential customers
- **Agent Configuration**: Uses OpenAI models via Mastra's unified model router (supports 47+ providers, 803+ models)
- **Memory System**: Persistent conversation history and semantic recall using LibSQL or PostgreSQL storage
- **Working Memory**: Maintains ongoing state about leads, preferences, and analysis across interactions

## Workflow Orchestration
- **Lead Discovery Workflow**: (`leadDiscoveryWorkflow`) Multi-step process coordinating data collection, analysis, scoring, and delivery
- **Cron-based Execution**: Daily automated runs via `registerCronWorkflow` for scheduled lead generation
- **Suspend/Resume**: Human-in-the-loop capability for manual review or approval steps
- **Step Retries**: Automatic retry mechanisms for transient failures (network issues, API rate limits)
- **Streaming Support**: Real-time progress updates during long-running workflows

## Tool System
- **Custom Tools**: Extensible tool framework for accessing external APIs and data sources
- **Web Scraping**: Cheerio integration for parsing career pages and company websites  
- **Search Integration**: Exa.js for intelligent web search and content discovery
- **Schema Validation**: Zod-based input/output validation for type safety

## Trigger Mechanisms
- **Time-based Triggers**: Cron workflows for daily lead discovery runs
- **Webhook Triggers**: Support for Slack, Telegram, and custom webhooks
- **API Routes**: Hono-based HTTP endpoints for external integrations

## Data Management
- **Storage Adapters**: LibSQL (local file or Turso) and PostgreSQL with pgvector support
- **Vector Search**: Semantic recall for finding relevant historical lead data
- **Thread/Resource Scoping**: Organized memory isolation per conversation or user
- **Snapshot System**: Complete workflow state persistence for resume capability

## Logging and Observability
- **Pino Logger**: Structured JSON logging with configurable levels (debug, info, warn, error)
- **Custom Logger**: ProductionPinoLogger extends MastraLogger for standardized output
- **Streaming Events**: Real-time event emission for monitoring workflow execution
- **Error Handling**: Comprehensive error categorization (MastraError, NonRetriableError)

## Development Workflow
- **Mastra CLI**: Development server, build tooling, and type checking
- **Mastra Playground**: Web UI for testing agents and visualizing workflow graphs (user-facing only)
- **TypeScript**: Strict mode, ES2022 target, bundler module resolution
- **Prettier**: Code formatting with automated checks

## Deployment Architecture
- **Google Cloud Platform**: Target deployment environment
- **Services**: Cloud Run (serverless containers), Cloud Scheduler (cron), BigQuery (analytics), GCS (storage)
- **Scalability**: Stateless execution model with external storage for state
- **Cost Optimization**: Serverless architecture with pay-per-use pricing

# External Dependencies

## AI/LLM Services
- **OpenAI**: Primary LLM provider (GPT-4o, GPT-4o-mini) via `@ai-sdk/openai`
- **OpenRouter**: Alternative provider access via `@openrouter/ai-sdk-provider`
- **Vercel AI SDK**: Core AI primitives and streaming (`ai` package v4.3.16)

## Data Storage
- **LibSQL**: Local SQLite-compatible database with Turso cloud support (`@mastra/libsql`)
- **PostgreSQL**: Production database with vector extensions (`@mastra/pg`, `@types/pg`)
- **Vector Databases**: Semantic search via pgvector or LibSQL vector support

## Workflow Infrastructure  
- **Inngest**: Durable workflow execution engine (`inngest`, `@mastra/inngest`, `@inngest/realtime`)
- **Inngest CLI**: Local development server and deployment tools (`inngest-cli`)

## Communication Channels
- **Slack**: Webhook integration and API client (`@slack/web-api`) for lead report delivery
- **Telegram**: Bot API integration for messaging (requires `TELEGRAM_BOT_TOKEN`)
- **Email**: SMTP via Replit connector system (`replitmail` utilities)

## Web Scraping & Search
- **Cheerio**: HTML parsing and DOM manipulation for career pages
- **Exa.js**: AI-powered web search for discovering company information and news

## Development Tools
- **TSX**: TypeScript execution for development (`tsx`)
- **Mastra CLI**: Framework tooling (`mastra` dev dependency)
- **Prettier**: Code formatting
- **TypeScript**: Type checking and compilation

## Model Context Protocol
- **MCP Server**: `@mastra/mcp` for tool discovery and integration

## Runtime Environment
- **Dotenv**: Environment variable management
- **Zod**: Runtime schema validation and type safety
- **Pino**: Production-grade structured logging

## Replit-Specific
- **Replit Connectors**: Authentication and service integration via `REPLIT_CONNECTORS_HOSTNAME`
- **Replit Identity**: Token-based authentication for deployed services