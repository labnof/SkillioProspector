import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import Exa from "exa-js";

/**
 * Enhanced Web Scraper Tool for Finnish Companies
 * 
 * Multi-source data collection including:
 * - Job postings via AI-powered search (Exa)
 * - News and press releases
 * - Company announcements
 * - Known Finnish tech companies as fallback
 * 
 * Uses AI-powered search (Exa) to find Finnish companies investing in data/AI.
 * No web scraping of job boards (unreliable), instead relies on Exa's intelligence
 * plus a curated list of major Finnish tech companies.
 */
export const webScraperTool = createTool({
  id: "web-scraper-tool",
  
  description: `Advanced AI-powered search tool that finds Finnish companies hiring for data/AI roles.
    Uses Exa AI search to discover relevant companies from job postings, news, and company pages.
    Includes major Finnish tech companies as guaranteed baseline.`,
  
  inputSchema: z.object({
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
    logger?.info('🔧 [webScraperTool] Starting execution with params:', { 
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
      'ML engineer', 'data platform', 'analytics engineer', 'MLOps',
      'data-insinööri', 'koneoppiminen', 'tekoäly', 'data-asiantuntija'
    ];
    
    const sourcesUsed: string[] = [];
    
    // Helper to validate company name
    const isValidCompanyName = (name: string): boolean => {
      if (!name || name.length < 3) return false;
      // Reject generic single words or URL slugs
      if (name.toLowerCase() === 'unknown company') return false;
      if (name.split(' ').length === 1 && name.length < 4) return false;
      return true;
    };
    
    // Helper function to extract clean company name
    const extractCompanyName = (title: string, url: string): string => {
      // Try to get from title first (before dash or pipe)
      let name = title.split('-')[0].split('|')[0].split('–')[0].trim();
      
      // If too short, try domain
      if (!isValidCompanyName(name)) {
        try {
          const hostname = new URL(url).hostname.replace('www.', '');
          const parts = hostname.split('.');
          name = parts[0];
          // Capitalize first letter
          name = name.charAt(0).toUpperCase() + name.slice(1);
        } catch {
          name = 'Unknown Company';
        }
      }
      
      return name;
    };
    
    // Helper function to add or update company in the map
    const addOrUpdateCompany = (name: string, data: Partial<typeof companies extends Map<string, infer T> ? T : never>) => {
      if (!isValidCompanyName(name)) {
        return;
      }
      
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
        
        // Targeted search queries for maximum relevance
        const searches = [
          {
            query: `Finnish companies hiring data engineer machine learning AI positions ${new Date().getFullYear()}`,
            numResults: 25,
            includeDomains: ['.fi'],
          },
          {
            query: 'suomalaiset yritykset palkkaavat data-insinööri tekoäly koneoppiminen',
            numResults: 20,
            includeDomains: ['.fi'],
          },
          {
            query: 'Finland tech startup AI data science job openings career',
            numResults: 15,
            includeDomains: ['.fi'],
          },
        ];
        
        for (const searchConfig of searches) {
          try {
            logger?.info(`🔍 [webScraperTool] Searching: ${searchConfig.query.substring(0, 50)}...`);
            
            const results = await exa.searchAndContents(searchConfig.query, {
              numResults: searchConfig.numResults,
              type: 'auto',
              includeDomains: searchConfig.includeDomains,
              text: { maxCharacters: 1000 },
            });
            
            logger?.info(`📊 [webScraperTool] AI search found ${results.results.length} results`);
            
            for (const result of results.results) {
              try {
                if (!result.text || result.text.length < 50) {
                  continue; // Skip results with no meaningful content
                }
                
                // Extract company name
                const companyName = extractCompanyName(result.title || '', result.url);
                
                if (!isValidCompanyName(companyName)) {
                  logger?.debug(`[webScraperTool] Skipping invalid company name: ${companyName}`);
                  continue;
                }
                
                // Relaxed relevance check - Exa already filtered for relevance
                // Just verify it's related to hiring/jobs/AI/data in some way
                const textLower = result.text.toLowerCase();
                const titleLower = (result.title || '').toLowerCase();
                const urlLower = result.url.toLowerCase();
                
                // Very broad relevance check
                const hasRelevantKeywords = keywords.some(keyword => 
                  textLower.includes(keyword.toLowerCase()) || 
                  titleLower.includes(keyword.toLowerCase())
                );
                
                const hasJobContext = 
                  textLower.includes('position') ||
                  textLower.includes('hiring') ||
                  textLower.includes('career') ||
                  textLower.includes('job') ||
                  textLower.includes('palkkaa') ||
                  textLower.includes('rekry') ||
                  textLower.includes('työ') ||
                  urlLower.includes('career') ||
                  urlLower.includes('jobs');
                
                // Accept if has keywords OR job context (Exa already pre-filtered)
                if (!hasRelevantKeywords && !hasJobContext) {
                  logger?.debug(`[webScraperTool] Skipping irrelevant result: ${result.title}`);
                  continue;
                }
                
                // Check if it's a job posting
                const isJobPosting = 
                  urlLower.includes('/job') || 
                  urlLower.includes('/career') || 
                  urlLower.includes('/tyopaikka') ||
                  urlLower.includes('/rekry') ||
                  urlLower.includes('/ura') ||
                  titleLower.includes('engineer') || 
                  titleLower.includes('scientist') ||
                  titleLower.includes('developer') ||
                  titleLower.includes('insinööri') ||
                  titleLower.includes('kehittäjä');
                
                if (isJobPosting) {
                  addOrUpdateCompany(companyName, {
                    jobPostings: [{
                      title: result.title || 'Data/AI Position',
                      url: result.url,
                      description: result.text?.substring(0, 500),
                      postedDate: result.publishedDate || new Date().toISOString().split('T')[0],
                    }],
                    sourceUrls: [result.url],
                  });
                } else {
                  // Check if it's relevant news
                  const isRelevantNews = 
                    textLower.includes('hiring') || 
                    textLower.includes('palkkaa') ||
                    textLower.includes('rekrytointi') ||
                    textLower.includes('investment') || 
                    textLower.includes('sijoitus') ||
                    textLower.includes('funding') ||
                    textLower.includes('rahoitus') ||
                    textLower.includes('growth') ||
                    textLower.includes('kasvu');
                  
                  if (isRelevantNews) {
                    addOrUpdateCompany(companyName, {
                      newsArticles: [{
                        title: result.title || 'Company News',
                        url: result.url,
                        summary: result.text?.substring(0, 300),
                        publishedDate: result.publishedDate,
                      }],
                      sourceUrls: [result.url],
                    });
                  }
                }
              } catch (err) {
                logger?.warn(`⚠️ [webScraperTool] Error processing AI search result`, {
                  error: err instanceof Error ? err.message : String(err)
                });
              }
            }
            
            // Rate limiting between searches
            await new Promise(resolve => setTimeout(resolve, 1000));
            
          } catch (searchError) {
            logger?.warn(`⚠️ [webScraperTool] Search query failed`, {
              query: searchConfig.query.substring(0, 50),
              error: searchError instanceof Error ? searchError.message : String(searchError)
            });
          }
        }
      } catch (error) {
        logger?.error('❌ [webScraperTool] AI search error:', {
          error: error instanceof Error ? error.message : String(error),
        });
      }
    } else {
      logger?.info('⚠️ [webScraperTool] Exa API key not found, skipping AI search');
    }
    
    // Add known Finnish tech companies as baseline (guaranteed leads)
    const majorFinnishTechCompanies = [
      { 
        name: 'Reaktor', 
        careerUrl: 'https://www.reaktor.com/careers',
        description: 'Leading Finnish digital consultancy with strong data/AI practice'
      },
      { 
        name: 'Vincit', 
        careerUrl: 'https://www.vincit.fi/careers',
        description: 'Award-winning software company, frequent AI/ML hiring'
      },
      { 
        name: 'Solita', 
        careerUrl: 'https://www.solita.fi/en/careers',
        description: 'Major Finnish data consultancy, continuous data engineer hiring'
      },
      { 
        name: 'Futurice', 
        careerUrl: 'https://futurice.com/careers',
        description: 'Innovation-focused tech company with ML/AI teams'
      },
      { 
        name: 'Wolt', 
        careerUrl: 'https://careers.wolt.com/en/jobs',
        description: 'Tech unicorn with extensive data science and ML engineering'
      },
      { 
        name: 'Supercell', 
        careerUrl: 'https://supercell.com/en/careers',
        description: 'Gaming giant using data analytics and ML extensively'
      },
      { 
        name: 'Rovio', 
        careerUrl: 'https://www.rovio.com/careers',
        description: 'Mobile gaming company with data analytics needs'
      },
      { 
        name: 'Nokia', 
        careerUrl: 'https://www.nokia.com/about-us/careers',
        description: 'Major telecom with AI/ML research and engineering'
      },
      { 
        name: 'Neste', 
        careerUrl: 'https://www.neste.com/for-you/career-and-working-neste',
        description: 'Energy company investing in data-driven optimization'
      },
      { 
        name: 'Nordea', 
        careerUrl: 'https://www.nordea.com/en/career',
        description: 'Major Nordic bank with growing data science teams'
      },
    ];
    
    logger?.info('🏢 [webScraperTool] Adding major Finnish tech companies');
    sourcesUsed.push('Finnish Tech Companies');
    
    for (const company of majorFinnishTechCompanies) {
      addOrUpdateCompany(company.name, {
        careerPageUrl: company.careerUrl,
        sourceUrls: [company.careerUrl],
        jobPostings: [{
          title: 'Data/AI Positions Available',
          url: company.careerUrl,
          description: company.description,
          postedDate: new Date().toISOString().split('T')[0],
        }],
      });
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
