import { chat, maxIterations } from '@tanstack/ai';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { gatewayModel } from '@/lib/ai.server';

const SYSTEM_PROMPT = `You are Brief, the AI assistant for BriefReady — a tool that transforms vague client messages into verified project scopes. Help users understand how to analyze briefs, interpret risk scores (Confirmed means stated clearly, Unclear means mentioned but vague, Missing means essential but never mentioned), use the clarification question library, and navigate the workspace. Keep answers short, clear, and actionable. The app is built for founders, agencies and consultants who need clarity before the kickoff call.`;

export const chatWithBrief = createServerFn({ method: 'POST' })
  .validator(z.object({ messages: z.array(z.any()).max(20) }))
  .handler(({ data, context }) => {
    const base44 = context.getBase44();
    return chat({
      adapter: gatewayModel(base44),
      messages: data.messages,
      systemPrompts: [SYSTEM_PROMPT],
      agentLoopStrategy: maxIterations(3),
    });
  });
