import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import * as cheerio from "cheerio";
import Exa from "exa-js";

/**
 * Enhanced Web Scraper Tool for Finnish Companies
 * 
 * Multi-source data collection including:
 * - Job postings (job boards, company career pages)
 * - News and press releases
 * - Company announcements and blog posts
 * - LinkedIn-style professional posts
 * 
 * Uses both direct web scraping and AI-powered search (Exa) to find
 * Finnish companies investing in data/AI.
 */
export const webScraperTool = createTool({
  id: "web-scraper-tool",
  
  description: `Advanced scraper that finds Finnish companies hiring for data/AI roles using multiple sources:
    job boards, company career pages, news articles, press releases, and professional social posts.
    Uses AI-powered search to discover relevant companies and signals.`,
  
  inputSchema: z.object({
    sources: z.array(z.string()).optional().describe("Specific URLs to scrape (optional if using AI search)"),
    keywords: z.array(z.string()).optional().describe("Keywords to search for (e.g., 'AI', 'Data', 'ML')"),
    useAISearch: z.boolean().optional().describe("Use Exa AI search to find relevant content"),
    searchQuery: z.string().optional().describe("Natural language search query for AI search"),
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
  
  execute: async ({ context, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info('🔧 [webScraperTool] Starting enhanced scraping', { 
      sourceCount: context.sources?.length || 0,
      keywords: context.keywords,
      useAISearch: context.useAISearch,
    });
    
    const companies: Map<string, {
      name: string;
      jobPostings: Array<{
        title: string;
        url: string;
        description?: string;
        postedDate?: string;
      }>;
      newsArticles?: Array<{
        title: string;
        url: string;
        summary?: string;
        publishedDate?: string;
      }>;
      careerPageUrl?: string;
      linkedInPosts?: Array<{
        text: string;
        url: string;
      }>;
      sourceUrls: Array<string>;
    }> = new Map();
    
    const keywords = context.keywords || [
      'data engineer', 'machine learning', 'AI', 'data scientist', 
      'ML engineer', 'data platform', 'analytics engineer', 'MLOps'
    ];
    
    const sourcesUsed: string[] = [];
    
    // Helper function to add or update company in the map
    const addOrUpdateCompany = (name: string, data: Partial<typeof companies extends Map<string, infer T> ? T : never>) => {
      if (!companies.has(name)) {
        companies.set(name, {
          name,
          jobPostings: [],
          sourceUrls: [],
          ...data,
        });
      }
      const company = companies.get(name)!;
      
      if (data.jobPostings) {
        company.jobPostings.push(...data.jobPostings);
      }
      if (data.newsArticles) {
        company.newsArticles = [...(company.newsArticles || []), ...data.newsArticles];
      }
      if (data.linkedInPosts) {
        company.linkedInPosts = [...(company.linkedInPosts || []), ...data.linkedInPosts];
      }
      if (data.careerPageUrl && !company.careerPageUrl) {
        company.careerPageUrl = data.careerPageUrl;
      }
      if (data.sourceUrls) {
        company.sourceUrls = [...new Set([...company.sourceUrls, ...data.sourceUrls])];
      }
    };
    
    // Use AI-powered search if enabled
    if (context.useAISearch && process.env.EXA_API_KEY) {
      try {
        logger?.info('🤖 [webScraperTool] Using AI-powered search (Exa)');
        sourcesUsed.push('AI Search (Exa)');
        
        const exa = new Exa(process.env.EXA_API_KEY);
        const searchQuery = context.searchQuery || 
          `Finnish companies hiring for data engineer, machine learning engineer, AI specialist, or data scientist positions in ${new Date().getFullYear()}`;
        
        const results = await exa.searchAndContents(searchQuery, {
          numResults: 20,
          type: 'auto',
          category: 'company',
          includeDomains: ['.fi'],
        });
        
        logger?.info(`🔍 [webScraperTool] AI search found ${results.results.length} results`);
        
        for (const result of results.results) {
          try {
            const response = await fetch(result.url, {
              headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SkillioBotScanner/1.0)' },
            });
            
            if (response.ok) {
              const html = await response.text();
              const $ = cheerio.load(html);
              
              // Extract company name from title or domain
              const companyName = (result.title || '').split('-')[0].trim() || 
                new URL(result.url).hostname.replace('www.', '').split('.')[0];
              
              // Check if it's a job posting
              const titleLower = (result.title || '').toLowerCase();
              const isJobPosting = result.url.includes('/job') || result.url.includes('/career') ||
                titleLower.includes('engineer') || titleLower.includes('scientist');
              
              if (isJobPosting) {
                addOrUpdateCompany(companyName, {
                  jobPostings: [{
                    title: result.title || 'Untitled Position',
                    url: result.url,
                    description: result.text?.substring(0, 500),
                    postedDate: result.publishedDate || new Date().toISOString().split('T')[0],
                  }],
                  sourceUrls: [result.url],
                });
              } else {
                // Likely a news article or press release
                addOrUpdateCompany(companyName, {
                  newsArticles: [{
                    title: result.title || 'Untitled Article',
                    url: result.url,
                    summary: result.text?.substring(0, 300),
                    publishedDate: result.publishedDate,
                  }],
                  sourceUrls: [result.url],
                });
              }
            }
          } catch (err) {
            logger?.warn(`⚠️ [webScraperTool] Error processing AI search result: ${result.url}`);
          }
        }
      } catch (error) {
        logger?.error('❌ [webScraperTool] AI search error:', {
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
    
    // Scrape traditional sources if provided
    if (context.sources && context.sources.length > 0) {
      logger?.info('📝 [webScraperTool] Scraping traditional sources...');
      sourcesUsed.push('Direct Web Scraping');
      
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
          
          // Find job listings
          const jobElements = $('article, .job-listing, .job-card, [data-job], .vacancy').slice(0, 20);
          logger?.info(`📋 [webScraperTool] Found ${jobElements.length} potential job listings`);
          
          jobElements.each((_, element) => {
            const $el = $(element);
            
            const title = $el.find('h2, h3, .job-title, [class*="title"]').first().text().trim();
            const company = $el.find('.company, .employer, [class*="company"]').first().text().trim()
              || $el.find('a[href*="/company/"]').first().text().trim()
              || 'Unknown Company';
            
            const jobUrl = $el.find('a').first().attr('href') || '';
            const fullUrl = jobUrl.startsWith('http') ? jobUrl : new URL(jobUrl, sourceUrl).href;
            const description = $el.find('.description, .summary, p').first().text().trim();
            
            const matchesKeywords = keywords.some(keyword => 
              title.toLowerCase().includes(keyword.toLowerCase()) ||
              description.toLowerCase().includes(keyword.toLowerCase())
            );
            
            if (matchesKeywords && title && company !== 'Unknown Company') {
              addOrUpdateCompany(company, {
                jobPostings: [{
                  title,
                  url: fullUrl,
                  description: description.substring(0, 500),
                  postedDate: new Date().toISOString().split('T')[0],
                }],
                sourceUrls: [sourceUrl],
              });
            }
          });
          
        } catch (error) {
          logger?.error(`❌ [webScraperTool] Error scraping ${sourceUrl}:`, { 
            error: error instanceof Error ? error.message : String(error) 
          });
        }
      }
    }
    
    const companiesArray = Array.from(companies.values());
    
    logger?.info('✅ [webScraperTool] Scraping complete', { 
      totalCompanies: companiesArray.length,
      sourcesUsed,
    });
    
    return {
      companies: companiesArray,
      scrapedAt: new Date().toISOString(),
      totalCompaniesFound: companiesArray.length,
      sourcesUsed,
    };
  },
});
