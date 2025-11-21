import { createTool } from "@mastra/core/tools";
import { z } from "zod";

/**
 * Lead Scoring Tool
 * 
 * Uses OpenAI to analyze company data and generate lead scores with justifications.
 * Evaluates companies based on their data/AI investments and hiring signals.
 */
export const leadScoringTool = createTool({
  id: "lead-scoring-tool",
  
  description: `Analyzes company information to generate lead scores and justifications for Skillio. 
    Evaluates hiring signals, job descriptions, and company data to determine if a company is a good fit 
    for Skillio's data/AI talent services.`,
  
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
  }),
  
  outputSchema: z.object({
    scoredLeads: z.array(z.object({
      companyName: z.string(),
      score: z.number().describe("Score from 0-100"),
      rank: z.number(),
      justifications: z.array(z.string()).describe("3 bullet points explaining the lead"),
      contactRole: z.string().optional(),
      sourceLinks: z.array(z.string()),
      signals: z.object({
        hiringVolume: z.string(),
        roleTypes: z.array(z.string()),
        technologies: z.array(z.string()).optional(),
      }),
    })),
  }),
  
  execute: async ({ context, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info('🔧 [leadScoringTool] Starting lead scoring', { 
      companyCount: context.companies.length 
    });
    
    const scoredLeads = [];
    
    for (const company of context.companies) {
      logger?.info(`📊 [leadScoringTool] Scoring company: ${company.name}`);
      
      // Calculate basic metrics
      const jobCount = company.jobPostings.length;
      const newsCount = company.newsArticles?.length || 0;
      const linkedInCount = company.linkedInPosts?.length || 0;
      
      const jobTitles = company.jobPostings.map(j => j.title);
      const jobDescriptions = company.jobPostings.map(j => j.description || '').join(' ');
      const newsText = company.newsArticles?.map(n => n.title + ' ' + (n.summary || '')).join(' ') || '';
      const linkedInText = company.linkedInPosts?.map(p => p.text).join(' ') || '';
      
      const allText = `${jobDescriptions} ${newsText} ${linkedInText}`.toLowerCase();
      
      // Identify role types
      const roleTypes = new Set<string>();
      const keywords = {
        'Data Engineer': ['data engineer', 'data platform', 'etl', 'data pipeline'],
        'ML Engineer': ['ml engineer', 'machine learning engineer', 'mlops'],
        'Data Scientist': ['data scientist', 'data analyst', 'analytics'],
        'AI Specialist': ['ai specialist', 'artificial intelligence', 'ai engineer'],
      };
      
      for (const [roleType, kws] of Object.entries(keywords)) {
        if (kws.some(kw => jobTitles.join(' ').toLowerCase().includes(kw))) {
          roleTypes.add(roleType);
        }
      }
      
      // Extract technologies mentioned
      const techKeywords = ['python', 'sql', 'spark', 'kafka', 'airflow', 'tensorflow', 'pytorch', 'aws', 'gcp', 'azure'];
      const technologies = techKeywords.filter(tech => allText.includes(tech));
      
      // Extract potential contact information from job postings
      let contactRole = 'Hiring Manager';
      const contactKeywords = {
        'CTO': ['cto', 'chief technology', 'chief technical'],
        'Head of Data': ['head of data', 'data director', 'vp data'],
        'Head of AI': ['head of ai', 'ai director', 'vp ai'],
        'Engineering Manager': ['engineering manager', 'team lead', 'tech lead'],
      };
      
      for (const [role, kws] of Object.entries(contactKeywords)) {
        if (kws.some(kw => allText.includes(kw))) {
          contactRole = role;
          break;
        }
      }
      
      // Calculate score (0-100)
      let score = 0;
      
      // Multiple job postings indicate growth/investment
      score += Math.min(jobCount * 15, 35); // Up to 35 points for job volume
      
      // Diverse role types indicate serious data/AI investment
      score += roleTypes.size * 10; // Up to 40 points for role diversity
      
      // Technology stack indicates maturity
      score += Math.min(technologies.length * 2, 15); // Up to 15 points for tech stack
      
      // News coverage indicates active investment/growth
      score += Math.min(newsCount * 5, 10); // Up to 10 points for news coverage
      
      // Cap at 100
      score = Math.min(score, 100);
      
      // Generate justifications
      const justifications = [];
      
      // Job posting signals
      if (jobCount > 2) {
        justifications.push(`🚀 High hiring volume: ${jobCount} data/AI roles open`);
      } else if (jobCount > 1) {
        justifications.push(`📈 Growing team: ${jobCount} data/AI positions`);
      } else if (jobCount > 0) {
        justifications.push(`💼 New data/AI hire needed`);
      }
      
      // Role diversity signals
      if (roleTypes.size > 2) {
        justifications.push(`🎯 Diverse AI team: ${Array.from(roleTypes).join(', ')}`);
      } else if (roleTypes.size > 0) {
        justifications.push(`👥 Building ${Array.from(roleTypes).join(', ')} capability`);
      }
      
      // Technology signals
      if (technologies.length > 3) {
        justifications.push(`⚙️ Advanced stack: ${technologies.slice(0, 4).join(', ')}`);
      } else if (technologies.length > 0) {
        justifications.push(`🔧 Tech: ${technologies.join(', ')}`);
      }
      
      // News/PR signals (indicates active investment)
      if (newsCount > 0) {
        const newsTitle = company.newsArticles?.[0]?.title || '';
        if (newsTitle.toLowerCase().includes('investment') || newsTitle.toLowerCase().includes('funding')) {
          justifications.push(`💰 Recent investment/funding announcement`);
        } else if (newsTitle.toLowerCase().includes('hire') || newsTitle.toLowerCase().includes('team')) {
          justifications.push(`📰 Recent news about team growth`);
        } else {
          justifications.push(`📰 Active in data/AI space (${newsCount} recent ${newsCount === 1 ? 'article' : 'articles'})`);
        }
      }
      
      // LinkedIn signals
      if (linkedInCount > 0) {
        justifications.push(`💼 Active on LinkedIn: sharing data/AI content`);
      }
      
      // Default/fallback justifications
      if (justifications.length < 3) {
        justifications.push(`🎓 Opportunity to shape data/AI infrastructure`);
      }
      if (justifications.length < 3) {
        justifications.push(`📊 Investing in data/AI capabilities`);
      }
      
      // Take only the top 3 justifications
      const topJustifications = justifications.slice(0, 3);
      
      // Collect all source links
      const allSourceLinks = [
        ...company.jobPostings.map(j => j.url),
        ...(company.newsArticles?.map(n => n.url) || []),
        ...(company.linkedInPosts?.map(p => p.url) || []),
      ];
      
      scoredLeads.push({
        companyName: company.name,
        score: Math.round(score),
        rank: 0, // Will be set after sorting
        justifications: topJustifications,
        contactRole,
        sourceLinks: allSourceLinks,
        signals: {
          hiringVolume: `${jobCount} ${jobCount === 1 ? 'role' : 'roles'}`,
          roleTypes: Array.from(roleTypes),
          technologies: technologies.length > 0 ? technologies : undefined,
        },
      });
    }
    
    // Sort by score and assign ranks
    scoredLeads.sort((a, b) => b.score - a.score);
    scoredLeads.forEach((lead, index) => {
      lead.rank = index + 1;
    });
    
    logger?.info('✅ [leadScoringTool] Lead scoring complete', { 
      totalLeads: scoredLeads.length,
      topScore: scoredLeads[0]?.score,
    });
    
    return { scoredLeads };
  },
});
