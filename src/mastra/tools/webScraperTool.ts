import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import * as cheerio from "cheerio";

/**
 * Web Scraper Tool for Finnish Companies
 * 
 * Fetches job postings and company career pages to identify companies
 * investing in data/AI talent.
 */
export const webScraperTool = createTool({
  id: "web-scraper-tool",
  
  description: `Scrapes job posting websites and company career pages to find Finnish companies 
    hiring for data/AI roles. Focuses on job titles like Data Engineer, ML Engineer, AI Specialist, 
    Data Scientist, and related positions.`,
  
  inputSchema: z.object({
    sources: z.array(z.string()).describe("List of URLs to scrape for job postings"),
    keywords: z.array(z.string()).optional().describe("Keywords to search for (e.g., 'AI', 'Data', 'ML')"),
  }),
  
  outputSchema: z.object({
    companies: z.array(z.object({
      name: z.string(),
      jobPostings: z.array(z.object({
        title: z.string(),
        url: z.string(),
        description: z.string().optional(),
        postedDate: z.string().optional(),
      })),
      careerPageUrl: z.string().optional(),
      sourceUrl: z.string(),
    })),
    scrapedAt: z.string(),
    totalCompaniesFound: z.number(),
  }),
  
  execute: async ({ context, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info('🔧 [webScraperTool] Starting execution with sources:', { 
      sourceCount: context.sources.length,
      keywords: context.keywords 
    });
    
    const companies: Array<{
      name: string;
      jobPostings: Array<{
        title: string;
        url: string;
        description?: string;
        postedDate?: string;
      }>;
      careerPageUrl?: string;
      sourceUrl: string;
    }> = [];
    
    // Default keywords for data/AI jobs
    const keywords = context.keywords || [
      'data engineer', 'machine learning', 'AI', 'data scientist', 
      'ML engineer', 'data platform', 'analytics engineer', 'MLOps'
    ];
    
    logger?.info('📝 [webScraperTool] Scraping sources...');
    
    for (const sourceUrl of context.sources) {
      try {
        logger?.info(`🌐 [webScraperTool] Fetching: ${sourceUrl}`);
        
        const response = await fetch(sourceUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; SkillioBotScanner/1.0)',
          },
        });
        
        if (!response.ok) {
          logger?.warn(`⚠️ [webScraperTool] Failed to fetch ${sourceUrl}: ${response.status}`);
          continue;
        }
        
        const html = await response.text();
        const $ = cheerio.load(html);
        
        // This is a generic scraper - in production, you'd have specific scrapers
        // for each job board (LinkedIn, Duunitori, Oikotie, etc.)
        // For now, we'll look for common patterns
        
        // Example: Find job listings (adjust selectors based on actual sites)
        const jobElements = $('article, .job-listing, .job-card, [data-job], .vacancy').slice(0, 20);
        
        logger?.info(`📋 [webScraperTool] Found ${jobElements.length} potential job listings`);
        
        const companyMap = new Map<string, any>();
        
        jobElements.each((_, element) => {
          const $el = $(element);
          
          // Extract job title
          const title = $el.find('h2, h3, .job-title, [class*="title"]').first().text().trim();
          
          // Extract company name
          const company = $el.find('.company, .employer, [class*="company"]').first().text().trim()
            || $el.find('a[href*="/company/"]').first().text().trim()
            || 'Unknown Company';
          
          // Extract URL
          const jobUrl = $el.find('a').first().attr('href') || '';
          const fullUrl = jobUrl.startsWith('http') ? jobUrl : new URL(jobUrl, sourceUrl).href;
          
          // Extract description
          const description = $el.find('.description, .summary, p').first().text().trim();
          
          // Check if this job matches our keywords
          const matchesKeywords = keywords.some(keyword => 
            title.toLowerCase().includes(keyword.toLowerCase()) ||
            description.toLowerCase().includes(keyword.toLowerCase())
          );
          
          if (matchesKeywords && title && company !== 'Unknown Company') {
            if (!companyMap.has(company)) {
              companyMap.set(company, {
                name: company,
                jobPostings: [],
                sourceUrl,
              });
            }
            
            companyMap.get(company).jobPostings.push({
              title,
              url: fullUrl,
              description: description.substring(0, 500), // Limit description length
              postedDate: new Date().toISOString().split('T')[0], // Placeholder
            });
          }
        });
        
        // Add companies found from this source
        companies.push(...Array.from(companyMap.values()));
        
      } catch (error) {
        logger?.error(`❌ [webScraperTool] Error scraping ${sourceUrl}:`, { 
          error: error instanceof Error ? error.message : String(error) 
        });
      }
    }
    
    logger?.info('✅ [webScraperTool] Scraping complete', { 
      totalCompanies: companies.length 
    });
    
    return {
      companies,
      scrapedAt: new Date().toISOString(),
      totalCompaniesFound: companies.length,
    };
  },
});
