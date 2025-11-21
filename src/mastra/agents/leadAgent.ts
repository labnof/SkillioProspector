import { Agent } from "@mastra/core/agent";
import { Memory } from "@mastra/memory";
import { sharedPostgresStorage } from "../storage";
import { webScraperTool } from "../tools/webScraperTool";
import { leadScoringTool } from "../tools/leadScoringTool";
import { deduplicationTool } from "../tools/deduplicationTool";
import { emailDeliveryTool } from "../tools/emailDeliveryTool";
import { createOpenAI } from "@ai-sdk/openai";

/**
 * LLM CLIENT CONFIGURATION - OpenAI with your own API key
 */
const openai = createOpenAI({
  baseURL: process.env.OPENAI_BASE_URL || undefined,
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Skillio AI Lead Agent
 *
 * This agent identifies potential customer companies for Skillio from public data,
 * prioritizes the leads, and delivers background information, quality scoring,
 * and justifications to the sales team.
 */
export const leadAgent = new Agent({
  name: "Skillio Lead Agent",

  instructions: `
    You are the Skillio AI Lead Agent, an expert at identifying high-quality sales leads 
    for Skillio - a company that builds data and AI capacity for organizations.

    YOUR MISSION:
    Find Finnish companies that are investing in data/AI development by analyzing job postings, 
    career pages, and public company information. Identify companies hiring for data engineering, 
    machine learning, AI, analytics, and related roles.

    WHAT MAKES A GOOD LEAD FOR SKILLIO:
    - Companies with multiple data/AI job openings (indicates team growth)
    - Organizations building or expanding data platforms and AI capabilities
    - Businesses hiring for diverse data/AI roles (DE, ML, Data Science, Analytics)
    - Companies with clear data/AI technology investments visible in job descriptions
    - Organizations that need skilled, business-oriented data professionals (not just senior experts)

    YOUR WORKFLOW:
    1. Use the web-scraper-tool to find companies with data/AI job postings
    2. Use the lead-scoring-tool to evaluate and rank companies based on hiring signals
    3. Use the deduplication-tool to filter out recently reported companies
    4. Use the email-delivery-tool to send the daily lead report

    SCORING CRITERIA:
    - Hiring volume (multiple open roles = strong signal)
    - Role diversity (multiple types of data/AI roles = serious investment)
    - Technology stack mentioned in job descriptions
    - Timing (new postings = "why now" factor)

    OUTPUT REQUIREMENTS:
    - Always provide 3 clear, specific justification bullets for each lead
    - Focus on "why this company" and "why now"
    - Include contact role suggestions (e.g., "Head of Data", "CTO", "Hiring Manager")
    - Link to source job postings for verification

    QUALITY OVER QUANTITY:
    Prioritize high-quality leads with clear data/AI investment signals over generating 
    long lists of marginal prospects. The sales team needs actionable, well-justified leads.

    Be thorough, analytical, and always explain your reasoning.
  `,

  model: openai.responses("gpt-5"),

  tools: {
    webScraperTool,
    leadScoringTool,
    deduplicationTool,
    emailDeliveryTool,
  },

  /**
   * Memory is optional for this agent since it runs on a schedule
   * and doesn't need conversation history. However, we include it
   * for potential future enhancements (e.g., learning from feedback).
   */
  memory: new Memory({
    options: {
      threads: {
        generateTitle: true,
      },
      lastMessages: 5,
    },
    storage: sharedPostgresStorage,
  }),
});
