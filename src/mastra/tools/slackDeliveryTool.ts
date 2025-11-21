import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { WebClient } from "@slack/web-api";

/**
 * Slack Delivery Tool
 * 
 * Delivers daily lead reports to Slack channels with formatted messages
 * showing company names, scores, justifications, and source links.
 */
export const slackDeliveryTool = createTool({
  id: "slack-delivery-tool",
  
  description: `Sends formatted lead reports to Slack channels. Creates rich messages with 
    company information, lead scores, rankings, and justifications for the sales team.`,
  
  inputSchema: z.object({
    leads: z.array(z.object({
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
    channel: z.string().describe("Slack channel ID or name (e.g., '#sales-leads')"),
  }),
  
  outputSchema: z.object({
    success: z.boolean(),
    messagesSent: z.number(),
    error: z.string().optional(),
  }),
  
  execute: async ({ context, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info('🔧 [slackDeliveryTool] Starting Slack delivery', { 
      leadCount: context.leads.length,
      channel: context.channel,
    });
    
    const slackToken = process.env.SLACK_BOT_TOKEN;
    
    if (!slackToken) {
      const errorMessage = 'SLACK_BOT_TOKEN environment variable not set';
      logger?.error('❌ [slackDeliveryTool] Configuration error:', { error: errorMessage });
      return {
        success: false,
        messagesSent: 0,
        error: errorMessage,
      };
    }
    
    try {
      const client = new WebClient(slackToken);
      
      // Create header message
      const headerText = `🎯 *Daily Lead Report - ${new Date().toLocaleDateString('en-FI')}*\n\nFound ${context.leads.length} potential ${context.leads.length === 1 ? 'lead' : 'leads'} for Skillio:\n`;
      
      logger?.info('📤 [slackDeliveryTool] Sending header message');
      
      await client.chat.postMessage({
        channel: context.channel,
        text: headerText,
        blocks: [
          {
            type: "header",
            text: {
              type: "plain_text",
              text: `🎯 Daily Lead Report`,
              emoji: true
            }
          },
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: `*${new Date().toLocaleDateString('en-FI', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}*\n\nFound *${context.leads.length}* potential ${context.leads.length === 1 ? 'lead' : 'leads'} investing in data/AI:`
            }
          },
          {
            type: "divider"
          }
        ]
      });
      
      let messagesSent = 1;
      
      // Send each lead as a separate rich message
      for (const lead of context.leads) {
        logger?.info(`📧 [slackDeliveryTool] Sending lead: ${lead.companyName}`);
        
        // Create source links text
        const sourceLinksText = lead.sourceLinks
          .map((url, idx) => `<${url}|Source ${idx + 1}>`)
          .join(' • ');
        
        // Create role types text
        const roleTypesText = lead.signals.roleTypes.length > 0 
          ? lead.signals.roleTypes.join(', ') 
          : 'Various roles';
        
        // Create technologies text
        const techText = lead.signals.technologies && lead.signals.technologies.length > 0
          ? `\n*Tech Stack:* ${lead.signals.technologies.join(', ')}`
          : '';
        
        await client.chat.postMessage({
          channel: context.channel,
          text: `#${lead.rank} ${lead.companyName} (Score: ${lead.score})`,
          blocks: [
            {
              type: "section",
              text: {
                type: "mrkdwn",
                text: `*#${lead.rank} — ${lead.companyName}*\n📊 *Score:* ${lead.score}/100 | 👤 *Contact:* ${lead.contactRole || 'Hiring Manager'}`
              }
            },
            {
              type: "section",
              text: {
                type: "mrkdwn",
                text: `*Why this lead?*\n${lead.justifications.map(j => `• ${j}`).join('\n')}`
              }
            },
            {
              type: "section",
              text: {
                type: "mrkdwn",
                text: `*📈 Signals:*\n• ${lead.signals.hiringVolume} open\n• Roles: ${roleTypesText}${techText}`
              }
            },
            {
              type: "section",
              text: {
                type: "mrkdwn",
                text: `*🔗 Sources:* ${sourceLinksText}`
              }
            },
            {
              type: "divider"
            }
          ]
        });
        
        messagesSent++;
        
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      // Send footer
      await client.chat.postMessage({
        channel: context.channel,
        text: 'Report completed',
        blocks: [
          {
            type: "context",
            elements: [
              {
                type: "mrkdwn",
                text: `✅ Report generated by Skillio Lead Agent | <https://skillio.fi|Learn more about Skillio>`
              }
            ]
          }
        ]
      });
      
      messagesSent++;
      
      logger?.info('✅ [slackDeliveryTool] Slack delivery complete', {
        messagesSent,
        success: true,
      });
      
      return {
        success: true,
        messagesSent,
      };
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger?.error('❌ [slackDeliveryTool] Error sending to Slack:', { 
        error: errorMessage 
      });
      
      return {
        success: false,
        messagesSent: 0,
        error: errorMessage,
      };
    }
  },
});
