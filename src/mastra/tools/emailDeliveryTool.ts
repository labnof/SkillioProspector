import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { sendEmail, zSmtpMessage } from "../../../src/utils/replitmail";

/**
 * Email Delivery Tool
 * 
 * Sends daily lead reports via email using Replit Mail service.
 * Uses replitmail integration for proper authentication and delivery.
 */
export const emailDeliveryTool = createTool({
  id: "email-delivery-tool",
  
  description: `Sends formatted lead reports via email to the sales team. 
    Creates professional HTML emails with company information, scores, and justifications.`,
  
  inputSchema: z.object({
    recipients: z.array(z.string()).describe("Email addresses to send the report to"),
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
      }),
    })),
    reportDate: z.string(),
  }),
  
  outputSchema: z.object({
    success: z.boolean(),
    emailsSent: z.number(),
    error: z.string().optional(),
  }),
  
  execute: async ({ context, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info('🔧 [emailDeliveryTool] Starting email delivery', { 
      recipientCount: context.recipients.length,
      leadCount: context.leads.length,
    });
    
    // Format email content
    const subject = `Skillio Daily Leads - ${context.reportDate} (${context.leads.length} companies)`;
    
    const htmlBody = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .header { background: #2563eb; color: white; padding: 20px; border-radius: 8px; }
    .lead { border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin: 16px 0; }
    .lead-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
    .company-name { font-size: 20px; font-weight: bold; color: #1f2937; }
    .score { background: #10b981; color: white; padding: 4px 12px; border-radius: 16px; font-weight: bold; }
    .justification { margin: 8px 0; padding-left: 8px; }
    .meta { color: #6b7280; font-size: 14px; margin-top: 12px; }
    .links { margin-top: 8px; }
    .link { color: #2563eb; text-decoration: none; margin-right: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>🎯 Skillio Daily Lead Report</h1>
    <p>Date: ${context.reportDate} | Total Leads: ${context.leads.length}</p>
  </div>
  
  <div style="padding: 20px;">
    ${context.leads.map(lead => `
      <div class="lead">
        <div class="lead-header">
          <div>
            <div class="company-name">#${lead.rank} ${lead.companyName}</div>
            ${lead.contactRole ? `<div style="color: #6b7280; font-size: 14px;">Contact: ${lead.contactRole}</div>` : ''}
          </div>
          <div class="score">${lead.score}/100</div>
        </div>
        
        <div style="margin: 12px 0;">
          <strong>Why this lead matters:</strong>
          ${lead.justifications.map(j => `<div class="justification">• ${j}</div>`).join('')}
        </div>
        
        <div class="meta">
          <div>📊 ${lead.signals.hiringVolume}</div>
          <div>👥 Roles: ${lead.signals.roleTypes.join(', ')}</div>
        </div>
        
        <div class="links">
          <strong>Sources:</strong><br/>
          ${lead.sourceLinks.slice(0, 3).map((link, i) => 
            `<a href="${link}" class="link">Job ${i + 1}</a>`
          ).join('')}
        </div>
      </div>
    `).join('')}
  </div>
  
  <div style="padding: 20px; background: #f9fafb; border-radius: 8px; margin-top: 20px;">
    <p style="margin: 0; color: #6b7280;">
      <strong>About Skillio:</strong> We build data and AI capacity for companies by bringing in talent 
      and training existing employees. These leads represent organizations actively investing in data/AI development.
    </p>
  </div>
</body>
</html>
    `;
    
    const plainTextBody = `
🎯 SKILLIO DAILY LEAD REPORT
Date: ${context.reportDate} | Total Leads: ${context.leads.length}

${context.leads.map(lead => `
#${lead.rank} ${lead.companyName} - Score: ${lead.score}/100
${lead.contactRole ? `Contact: ${lead.contactRole}` : ''}

Why this lead matters:
${lead.justifications.map(j => `• ${j}`).join('\n')}

📊 ${lead.signals.hiringVolume}
👥 Roles: ${lead.signals.roleTypes.join(', ')}

Sources:
${lead.sourceLinks.slice(0, 3).map((link, i) => `Job ${i + 1}: ${link}`).join('\n')}
`).join('\n---\n')}

About Skillio: We build data and AI capacity for companies by bringing in talent and training existing employees.
    `.trim();
    
    try {
      // Validate email message structure using zSmtpMessage schema
      const emailMessage = {
        to: context.recipients,
        subject: subject,
        html: htmlBody,
        text: plainTextBody,
      };
      
      const validationResult = zSmtpMessage.safeParse(emailMessage);
      
      if (!validationResult.success) {
        const errorMessage = `Invalid email format: ${validationResult.error.message}`;
        logger?.error('❌ [emailDeliveryTool] Email validation failed:', { 
          error: validationResult.error.errors 
        });
        return {
          success: false,
          emailsSent: 0,
          error: errorMessage,
        };
      }
      
      let emailsSent = 0;
      let lastError: string | null = null;
      
      // Send email to each recipient using Replit Mail
      for (const recipient of context.recipients) {
        logger?.info(`📧 [emailDeliveryTool] Sending email to: ${recipient}`);
        
        try {
          await sendEmail({
            to: recipient,
            subject: subject,
            html: htmlBody,
            text: plainTextBody,
          });
          
          emailsSent++;
          logger?.info(`✅ [emailDeliveryTool] Successfully sent to: ${recipient}`);
        } catch (emailError) {
          const errorMessage = emailError instanceof Error ? emailError.message : String(emailError);
          lastError = errorMessage;
          logger?.error(`❌ [emailDeliveryTool] Failed to send to ${recipient}:`, { 
            error: errorMessage 
          });
        }
      }
      
      const success = emailsSent === context.recipients.length;
      
      // Store successfully reported companies in the database
      if (success && mastra?.storage && 'pool' in mastra.storage && context.leads.length > 0) {
        try {
          logger?.info('💾 [emailDeliveryTool] Storing reported companies in database');
          
          const pool = (mastra.storage as any).pool;
          const today = new Date().toISOString().split('T')[0];
          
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
          
          // Store each lead
          for (const lead of context.leads) {
            await pool.query(`
              INSERT INTO reported_companies (company_name, report_date, score)
              VALUES ($1, $2, $3)
              ON CONFLICT (company_name, report_date) DO NOTHING
            `, [lead.companyName, today, lead.score]);
          }
          
          logger?.info('💾 [emailDeliveryTool] Successfully stored reported companies');
        } catch (dbError) {
          logger?.warn('⚠️ [emailDeliveryTool] Failed to store reported companies (non-fatal)', {
            error: dbError instanceof Error ? dbError.message : String(dbError),
          });
          // Don't fail the email delivery if storage fails
        }
      }
      
      logger?.info('✅ [emailDeliveryTool] Email delivery complete', {
        emailsSent,
        totalRecipients: context.recipients.length,
        success,
      });
      
      return {
        success,
        emailsSent,
        error: lastError || undefined,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger?.error('❌ [emailDeliveryTool] Error sending emails:', { 
        error: errorMessage 
      });
      
      return {
        success: false,
        emailsSent: 0,
        error: errorMessage,
      };
    }
  },
});
