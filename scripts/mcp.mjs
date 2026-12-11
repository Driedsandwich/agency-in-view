import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { checkHeadline, HEADLINE_LIMIT } from '../src/rules.mjs';

const server = new McpServer({ name: 'agency-in-view', version: '1.0.0' });
server.registerTool('check_headline', {
  title: 'Check English headline wording',
  description: 'Flag language patterns that may omit the actor or place blame on the person affected. Returns spans, rewrite guidance and a rule-based provisional edit where available.',
  inputSchema: { headline: z.string().min(1).max(HEADLINE_LIMIT).refine((text) => text.trim().length > 0, 'Headline cannot be blank') },
  outputSchema: {
    headline: z.string(),
    offsetUnit: z.literal('UTF-16 code units'),
    suggestedRewrite: z.string().nullable(),
    findings: z.array(z.object({
      kind: z.enum(['actor-omitted', 'blame-framing']),
      quote: z.string(),
      start: z.number().int().nonnegative(),
      end: z.number().int().nonnegative(),
      guidance: z.string(),
    })),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
}, ({ headline }) => {
  const result = checkHeadline(headline);
  return { content: [{ type: 'text', text: JSON.stringify(result) }], structuredContent: result };
});

await server.connect(new StdioServerTransport());
