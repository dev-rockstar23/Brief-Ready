import { chat, maxIterations } from '@tanstack/ai';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { gatewayModel } from '@/lib/ai.server';
import { requireUser } from '@/lib/auth-middleware';
import { auditLog, AUDIT_EVENTS, checkRateLimit, sanitizeForPrompt } from '@/lib/security';

const SYSTEM_PROMPT = `You are Brief, the AI assistant for BriefReady — a tool that transforms vague client messages into verified project scopes. Help users understand how to analyze briefs, interpret risk scores (Confirmed means stated clearly, Unclear means mentioned but vague, Missing means essential but never mentioned), use the clarification question library, and navigate the workspace. Keep answers short, clear, and actionable. The app is built for founders, agencies and consultants who need clarity before the kickoff call.`;

export const chatWithBrief = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator(
    z.object({
      messages: z.array(z.object({
        role: z.enum(['user', 'assistant', 'system']),
        content: z.string().max(4000),
        parts: z.array(z.any()).optional(),
      })).max(20),
    }),
  )
  .handler(async ({ data, context }) => {
    const userId = context.user.id;
    const startTime = Date.now();

    // Rate limiting
    checkRateLimit(userId, "chatWithBrief");

    // Sanitize all user messages for prompt injection
    const sanitizedMessages = data.messages.map(msg => {
      if (msg.role === 'user') {
        const { sanitized, injectionDetected } = sanitizeForPrompt(msg.content);
        if (injectionDetected) {
          auditLog(AUDIT_EVENTS.PROMPT_INJECTION_ATTEMPT, context, {
            messageIndex: data.messages.indexOf(msg),
            originalLength: msg.content.length,
            sanitizedLength: sanitized.length,
          });
        }
        return { ...msg, content: sanitized };
      }
      return msg;
    });

    await auditLog(AUDIT_EVENTS.CHAT_REQUEST, context, {
      messageCount: sanitizedMessages.length,
      userMessageCount: sanitizedMessages.filter(m => m.role === 'user').length,
    });

    const base44 = context.getBase44();

    try {
      const result = await chat({
        adapter: gatewayModel(base44),
        messages: sanitizedMessages,
        systemPrompts: [SYSTEM_PROMPT],
        agentLoopStrategy: maxIterations(3),
      });

      await auditLog(AUDIT_EVENTS.CHAT_REQUEST, context, {
        success: true,
        durationMs: Date.now() - startTime,
      });

      return result;
    } catch (err) {
      await auditLog(AUDIT_EVENTS.CHAT_FAILED, context, {
        error: err.message,
        durationMs: Date.now() - startTime,
      });
      throw err;
    }
  });