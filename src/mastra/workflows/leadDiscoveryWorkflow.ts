import { createStep, createWorkflow } from "../inngest";
import { z } from "zod";
import { leadAgent } from "../agents/leadAgent";
import { webScraperTool } from "../tools/webScraperTool";
import { leadScoringTool } from "../tools/leadScoringTool";
import { deduplicationTool } from "../tools/deduplicationTool";
import { emailDeliveryTool } from "../tools/emailDeliveryTool";
import { slackDeliveryTool } from "../tools/slackDeliveryTool";

/**
 * Skillio Lead Discovery Workflow
 *
 * This workflow runs daily to:
 * 1. Scan public data sources for Finnish companies with data/AI investments
 * 2. Score and rank leads based on hiring signals
 * 3. Remove duplicate companies from recent reports
 * 4. Deliver daily lead report via email
 */

/**
 * Step 1: Scrape Job Boards
 * Directly calls the web scraper tool to fetch companies
 */
const scrapeJobBoards = createStep({
  id: "scrape-job-boards",
  description: "Scans job posting sites to identify Finnish companies hiring for data/AI roles",

  // Empty input schema for time-based trigger (no input required)
  inputSchema: z.object({}),

  outputSchema: z.object({
    companies: z.array(z.object({
      name: z.string(),
      jobPostings: z.array(z.object({
        title: z.string(),
        url: z.string(),
        description: z.string().optional(),
        postedDate: z.string().optional(),
      })),
      newsArticles: z.array(z.object({
        title: z.string(),
        url: z.string(),
        summary: z.string().optional(),
        publishedDate: z.string().optional(),
      })).optional(),
      careerPageUrl: z.string().optional(),
      linkedInPosts: z.array(z.object({
        text: z.string(),
        url: z.string(),
      })).optional(),
      sourceUrls: z.array(z.string()),
    })),
    scrapedAt: z.string(),
    totalCompaniesFound: z.number(),
    sourcesUsed: z.array(z.string()),
  }),

  execute: async ({ mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info('🚀 [Step 1] Starting enhanced data collection...');

    // Use AI-powered search if available, otherwise fallback to direct scraping
    const useAISearch = !!process.env.EXA_API_KEY;
    const fallbackJobBoards = [
      'https://www.duunitori.fi/tyopaikat?haku=data%20engineer',
      'https://www.duunitori.fi/tyopaikat?haku=machine%20learning',
      'https://www.oikotie.fi/tyopaikat/haku?jq=AI%20specialist',
    ];

    logger?.info('📝 [Step 1] Calling web scraper tool', {
      useAISearch,
      fallbackSources: useAISearch ? 0 : fallbackJobBoards.length,
    });

    // Call the tool with AI search if available, otherwise use direct scraping
    const result = await webScraperTool.execute({
      context: {
        useAISearch,
        searchQuery: useAISearch ? `Finnish companies hiring data engineer, machine learning engineer, AI specialist, data scientist positions ${new Date().getFullYear()}` : undefined,
        sources: useAISearch ? undefined : fallbackJobBoards, // Use direct URLs when Exa unavailable
        keywords: [
          'data engineer', 'machine learning', 'AI', 'data scientist',
          'ML engineer', 'data platform', 'analytics engineer', 'MLOps'
        ],
      },
      mastra,
      runtimeContext: {} as any,
    });

    logger?.info('✅ [Step 1] Data collection complete', {
      companiesFound: result.totalCompaniesFound,
      sourcesUsed: result.sourcesUsed,
    });

    return result;
  },
});

/**
 * Step 2: Score and Rank Leads
 * Directly calls the lead scoring tool to analyze companies
 */
const scoreAndRankLeads = createStep({
  id: "score-and-rank-leads",
  description: "Evaluates companies using AI-powered lead scoring to generate prioritized list with justifications",

  inputSchema: z.object({
    companies: z.array(z.object({
      name: z.string(),
      jobPostings: z.array(z.object({
        title: z.string(),
        url: z.string(),
        description: z.string().optional(),
        postedDate: z.string().optional(),
      })),
      newsArticles: z.array(z.object({
        title: z.string(),
        url: z.string(),
        summary: z.string().optional(),
        publishedDate: z.string().optional(),
      })).optional(),
      careerPageUrl: z.string().optional(),
      linkedInPosts: z.array(z.object({
        text: z.string(),
        url: z.string(),
      })).optional(),
      sourceUrls: z.array(z.string()),
    })),
    scrapedAt: z.string(),
    totalCompaniesFound: z.number(),
    sourcesUsed: z.array(z.string()),
  }),

  outputSchema: z.object({
    scoredLeads: z.array(z.object({
      companyName: z.string(),
      score: z.number(),
      rank: z.number(),
      justifications: z.array(z.string()),
      contactRole: z.string().optional(),
      sourceLinks: z.array(z.string()),
      signals: z.object({
        hiringVolume: z.string(),
        roleTypes: z.array(z.string()),
        technologies: z.array(z.string()).optional(),
      }),
    })),
  }),

  execute: async ({ inputData, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info('📊 [Step 2] Starting lead scoring...', {
      companyCount: inputData.companies.length
    });

    // Call the scoring tool directly
    const result = await leadScoringTool.execute({
      context: {
        companies: inputData.companies,
      },
      mastra,
      runtimeContext: {} as any,
    });

    logger?.info('✅ [Step 2] Lead scoring complete', {
      totalLeads: result.scoredLeads.length,
      topScore: result.scoredLeads[0]?.score,
    });

    return result;
  },
});

/**
 * Step 3: Remove Duplicates
 * Filters out companies reported in recent days
 */
const removeDuplicates = createStep({
  id: "remove-duplicates",
  description: "Filters out companies that were reported in the last 7 days to ensure fresh leads",

  inputSchema: z.object({
    scoredLeads: z.array(z.object({
      companyName: z.string(),
      score: z.number(),
      rank: z.number(),
      justifications: z.array(z.string()),
      contactRole: z.string().optional(),
      sourceLinks: z.array(z.string()),
      signals: z.any(),
    })),
  }),

  outputSchema: z.object({
    filteredLeads: z.array(z.object({
      companyName: z.string(),
      score: z.number(),
      rank: z.number(),
      justifications: z.array(z.string()),
      contactRole: z.string().optional(),
      sourceLinks: z.array(z.string()),
      signals: z.any(),
    })),
    duplicatesRemoved: z.number(),
    totalProcessed: z.number(),
  }),

  execute: async ({ inputData, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info('🔄 [Step 3] Starting deduplication...');

    // Call the deduplication tool directly
    const result = await deduplicationTool.execute({
      context: {
        leads: inputData.scoredLeads,
        daysToCheck: 7,
      },
      mastra,
      runtimeContext: {} as any,
    });

    logger?.info('✅ [Step 3] Deduplication complete', {
      originalCount: result.totalProcessed,
      filteredCount: result.filteredLeads.length,
      duplicatesRemoved: result.duplicatesRemoved,
    });

    return result;
  },
});

/**
 * Step 4: Deliver Daily Report
 * Sends formatted lead report via email
 */
const deliverReport = createStep({
  id: "deliver-report",
  description: "Sends formatted daily lead report to sales team via email",

  inputSchema: z.object({
    filteredLeads: z.array(z.object({
      companyName: z.string(),
      score: z.number(),
      rank: z.number(),
      justifications: z.array(z.string()),
      contactRole: z.string().optional(),
      sourceLinks: z.array(z.string()),
      signals: z.object({
        hiringVolume: z.string(),
        roleTypes: z.array(z.string()),
        technologies: z.array(z.string()).optional(),
      }),
    })),
    duplicatesRemoved: z.number(),
    totalProcessed: z.number(),
  }),

  outputSchema: z.object({
    reportDelivered: z.boolean(),
    deliveryMethod: z.string(),
    recipientCount: z.number(),
    success: z.boolean(),
  }),

  execute: async ({ inputData, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info('📧 [Step 4] Delivering daily lead report...', {
      leadCount: inputData.filteredLeads.length
    });

    // Get recipient emails from environment variable
    const recipientsEnv = process.env.LEAD_REPORT_RECIPIENTS;
    
    if (!recipientsEnv) {
      logger?.warn('⚠️ [Step 4] No LEAD_REPORT_RECIPIENTS configured, skipping email delivery');
      return {
        reportDelivered: false,
        deliveryMethod: 'email',
        recipientCount: 0,
        success: false,
      };
    }

    const recipients = recipientsEnv.split(',').map(email => email.trim());
    const reportDate = new Date().toISOString().split('T')[0];

    logger?.info('📝 [Step 4] Sending to recipients:', { recipients });

    // Call the email delivery tool directly
    const result = await emailDeliveryTool.execute({
      context: {
        recipients,
        leads: inputData.filteredLeads,
        reportDate,
      },
      mastra,
      runtimeContext: {} as any,
    });

    logger?.info('✅ [Step 4] Email delivery complete', {
      success: result.success,
      emailsSent: result.emailsSent,
    });

    // Also send to Slack if configured
    let slackSuccess = false;
    if (process.env.SLACK_BOT_TOKEN && process.env.SLACK_CHANNEL) {
      try {
        logger?.info('📱 [Step 4] Sending to Slack...');
        const slackResult = await slackDeliveryTool.execute({
          context: {
            leads: inputData.filteredLeads,
            channel: process.env.SLACK_CHANNEL,
          },
          mastra,
          runtimeContext: {} as any,
        });
        slackSuccess = slackResult.success;
        logger?.info('✅ [Step 4] Slack delivery complete', { 
          success: slackResult.success,
          messagesSent: slackResult.messagesSent,
        });
      } catch (slackError) {
        logger?.warn('⚠️ [Step 4] Slack delivery failed (non-fatal)', {
          error: slackError instanceof Error ? slackError.message : String(slackError),
        });
      }
    }

    const deliveryMethods = [
      result.success ? 'email' : null,
      slackSuccess ? 'slack' : null,
    ].filter(Boolean).join(', ') || 'none';

    return {
      reportDelivered: result.success || slackSuccess,
      deliveryMethod: deliveryMethods,
      recipientCount: result.emailsSent,
      success: result.success || slackSuccess,
    };
  },
});

/**
 * Create the workflow by chaining all steps
 */
export const leadDiscoveryWorkflow = createWorkflow({
  id: "lead-discovery-workflow",

  // Empty input schema for time-based trigger
  inputSchema: z.object({}) as any,

  // Final output schema matches the last step
  outputSchema: z.object({
    reportDelivered: z.boolean(),
    deliveryMethod: z.string(),
    recipientCount: z.number(),
    success: z.boolean(),
  }),
})
  .then(scrapeJobBoards as any)
  .then(scoreAndRankLeads as any)
  .then(removeDuplicates as any)
  .then(deliverReport as any)
  .commit();
