import {
  CreateMLCEngine,
  deleteModelAllInfoInCache,
  prebuiltAppConfig,
  type MLCEngine,
} from '@mlc-ai/web-llm';
import { reviewHeadline } from './prompt.mjs';
import { checkHeadline } from './rules.mjs';
import type { ModelRequest, ModelResponse, Suggestion } from './model-contract';

const modelId = 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC';
const modelRevision = '9bd564b064631febf14deadcac492efb761d60c3';
const appConfig = {
  model_list: prebuiltAppConfig.model_list
    .filter((record) => record.model_id === modelId)
    .map((record) => ({ ...record, model: `${record.model}/resolve/${modelRevision}/` })),
};
let engine: MLCEngine | undefined;
let cancelled = false;

function send(response: ModelResponse) {
  self.postMessage(response);
}

async function review(id: number, headline: string) {
  let suggestion: Suggestion | null = null;
  cancelled = false;
  try {
    if (!engine) throw new Error('The local model is not loaded.');
    const localEngine = engine;
    suggestion = await reviewHeadline(checkHeadline(headline), async ({ system, user, maxTokens, schema }) => {
      if (cancelled) throw new Error('Review cancelled.');
      const reply = await localEngine.chat.completions.create({
        messages: [
          ...(system ? [{ role: 'system' as const, content: system }] : []),
          { role: 'user', content: user },
        ],
        response_format: schema ? { type: 'json_object', schema: JSON.stringify(schema) } : undefined,
        temperature: 0,
        max_tokens: maxTokens,
        seed: 42,
      });
      const choice = reply.choices[0];
      if (choice?.finish_reason !== 'stop' || !choice.message.content) {
        throw new Error('Incomplete local model response.');
      }
      return choice.message.content;
    });
  } catch {
    // The deterministic wording checks remain available.
  } finally {
    await engine?.resetChat().catch(() => undefined);
  }
  send({ action: 'reviewed', id, suggestion: cancelled ? null : suggestion });
}

self.addEventListener('message', async ({ data }: MessageEvent<ModelRequest>) => {
  switch (data.action) {
    case 'load':
      try {
        engine = await CreateMLCEngine(modelId, {
          appConfig,
          logLevel: 'SILENT',
          initProgressCallback: ({ progress }) => send({ action: 'progress', progress }),
        }, { context_window_size: 2048 });
        send({ action: 'loaded' });
      } catch {
        send({ action: 'load-failed' });
      }
      break;
    case 'review':
      await review(data.id, data.headline);
      break;
    case 'interrupt':
      cancelled = true;
      engine?.interruptGenerate();
      break;
    case 'remove':
      try {
        await engine?.unload();
        engine = undefined;
        await deleteModelAllInfoInCache(modelId, appConfig);
        send({ action: 'removed' });
      } catch {
        send({ action: 'remove-failed' });
      }
      break;
  }
});
