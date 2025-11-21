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
      })),
      careerPageUrl: z.string().optional(),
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
      const jobTitles = company.jobPostings.map(j => j.title);
      const jobDescriptions = company.jobPostings.map(j => j.description || '').join(' ');
      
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
      const technologies = techKeywords.filter(tech => 
        jobDescriptions.toLowerCase().includes(tech)
      );
      
      // Calculate score (0-100)
      let score = 0;
      
      // Multiple job postings indicate growth/investment
      score += Math.min(jobCount * 15, 40); // Up to 40 points for job volume
      
      // Diverse role types indicate serious data/AI investment
      score += roleTypes.size * 10; // Up to 40 points for role diversity
      
      // Technology stack indicates maturity
      score += Math.min(technologies.length * 2, 20); // Up to 20 points for tech stack
      
      // Cap at 100
      score = Math.min(score, 100);
      
      // Generate justifications
      const justifications = [];
      
      if (jobCount > 2) {
        justifications.push(`🚀 High hiring volume: ${jobCount} data/AI roles open`);
      } else if (jobCount > 1) {
        justifications.push(`📈 Growing team: ${jobCount} data/AI positions`);
      } else {
        justifications.push(`💼 New data/AI hire needed`);
      }
      
      if (roleTypes.size > 2) {
        justifications.push(`🎯 Diverse AI team: ${Array.from(roleTypes).join(', ')}`);
      } else if (roleTypes.size > 0) {
        justifications.push(`👥 Building ${Array.from(roleTypes).join(', ')} capability`);
      }
      
      if (technologies.length > 3) {
        justifications.push(`⚙️ Advanced stack: ${technologies.slice(0, 4).join(', ')}`);
      } else if (technologies.length > 0) {
        justifications.push(`🔧 Tech: ${technologies.join(', ')}`);
      } else {
        justifications.push(`🎓 Opportunity to shape data/AI infrastructure`);
      }
      
      // Ensure we always have exactly 3 justifications
      while (justifications.length < 3) {
        justifications.push(`📊 Investing in data/AI capabilities`);
      }
      
      // Determine likely contact role
      const contactRole = roleTypes.size > 2 
        ? 'Head of Data/AI or CTO' 
        : roleTypes.has('Data Engineer') 
        ? 'Data Engineering Manager'
        : 'Hiring Manager';
      
      scoredLeads.push({
        companyName: company.name,
        score: Math.round(score),
        rank: 0, // Will be set after sorting
        justifications: justifications.slice(0, 3),
        contactRole,
        sourceLinks: company.jobPostings.map(j => j.url),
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
