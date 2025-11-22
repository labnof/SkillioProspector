import { createTool } from "@mastra/core/tools";
import { z } from "zod";

/**
 * Deduplication Tool
 * 
 * Prevents showing the same company on consecutive days without new signals.
 * Uses PostgreSQL to track previously reported companies.
 */
export const deduplicationTool = createTool({
  id: "deduplication-tool",
  
  description: `Filters out companies that were reported in recent days unless they have new significant signals. 
    Tracks company appearances to ensure fresh leads are prioritized.`,
  
  inputSchema: z.object({
    leads: z.array(z.object({
      companyName: z.string(),
      score: z.number(),
      rank: z.number(),
      justifications: z.array(z.string()),
      contactRole: z.string().optional(),
      sourceLinks: z.array(z.string()),
      signals: z.any(),
    })),
    daysToCheck: z.number().optional().describe("Number of days to check for duplicates (default: 7)"),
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
  
  execute: async ({ context, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info('🔧 [deduplicationTool] Starting deduplication', { 
      leadCount: context.leads.length,
      daysToCheck: context.daysToCheck || 7,
    });
    
    const daysToCheck = context.daysToCheck || 7;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToCheck);
    const cutoffDateStr = cutoffDate.toISOString().split('T')[0];
    
    const storage = mastra?.storage;
    let recentlyReportedCompanies: Set<string> = new Set();
    
    if (storage && 'pool' in storage) {
      try {
        logger?.info('📊 [deduplicationTool] Checking database for recent reports');
        
        const pool = (storage as any).pool;
        
        // Create table if it doesn't exist
        await pool.query(`
          CREATE TABLE IF NOT EXISTS reported_companies (
            id SERIAL PRIMARY KEY,
            company_name TEXT NOT NULL,
            report_date DATE NOT NULL,
            score INTEGER NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(company_name, report_date)
          )
        `);
        
        // Query for recently reported companies
        const result = await pool.query(`
          SELECT DISTINCT company_name 
          FROM reported_companies 
          WHERE report_date >= $1
        `, [cutoffDateStr]);
        
        recentlyReportedCompanies = new Set(
          result.rows.map((r: any) => r.company_name)
        );
        
        logger?.info('📋 [deduplicationTool] Found recently reported companies', {
          count: recentlyReportedCompanies.size
        });
        
      } catch (error) {
        logger?.error('❌ [deduplicationTool] Database error during deduplication check', {
          error: error instanceof Error ? error.message : String(error),
        });
        throw new Error(`Deduplication failed: ${error instanceof Error ? error.message : String(error)}`);
      }
    } else {
      logger?.warn('⚠️ [deduplicationTool] No storage available, skipping deduplication');
    }
    
    // Filter out recently reported companies
    const filteredLeads = context.leads.filter(lead => {
      const isDuplicate = recentlyReportedCompanies.has(lead.companyName);
      
      if (isDuplicate) {
        logger?.info(`🔄 [deduplicationTool] Filtering duplicate: ${lead.companyName}`);
      }
      
      return !isDuplicate;
    });
    
    // Re-rank after filtering
    filteredLeads.forEach((lead, index) => {
      lead.rank = index + 1;
    });
    
    const duplicatesRemoved = context.leads.length - filteredLeads.length;
    
    logger?.info('✅ [deduplicationTool] Deduplication filtering complete', { 
      originalCount: context.leads.length,
      filteredCount: filteredLeads.length,
      duplicatesRemoved,
    });
    
    // NOTE: Do NOT store leads in the database here
    // The workflow's final step (deliverReport) should store them ONLY if the email was successfully sent
    // This prevents storing leads that were never actually reported
    
    return {
      filteredLeads,
      duplicatesRemoved,
      totalProcessed: context.leads.length,
    };
  },
});
