import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { examples } from '../src/examples.mjs';
import { reviewHeadline } from '../src/prompt.mjs';
import { checkHeadline } from '../src/rules.mjs';

const [completion, model] = process.argv.slice(2);
if (!completion || !model) {
  console.error('Usage: node scripts/generate-samples.mjs /path/to/llama-completion /path/to/qwen2.5-1.5b-instruct-q4_k_m.gguf');
  process.exit(2);
}

function complete({ system, user, maxTokens, schema }) {
  const systemTurn = system ? `<|im_start|>system\n${system}<|im_end|>\n` : '';
  const prompt = `${systemTurn}<|im_start|>user\n${user}<|im_end|>\n<|im_start|>assistant\n`;
  const args = [
    '-m', resolve(model), '-ngl', '0', '-t', '2', '-b', '128', '-c', '2048', '-n', String(maxTokens),
    '--temp', '0', '--seed', '42', '--no-display-prompt', '--no-conversation', '--no-escape',
    '--simple-io', '-p', prompt,
  ];
  if (schema) args.push('--json-schema', JSON.stringify(schema));
  const result = spawnSync(resolve(completion), args, {
    encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, timeout: 120_000,
  });
  if (result.error || result.status !== 0) throw result.error ?? new Error(result.stderr.trim());
  return result.stdout.replace(/\s*\[end of text\]\s*$/, '').trim();
}

const answers = {};
for (const example of examples) {
  try {
    answers[example.id] = await reviewHeadline(checkHeadline(example.headline), async (job) => complete(job));
    console.error(`${example.id}: generated on CPU`, JSON.stringify(answers[example.id]));
  } catch (error) {
    answers[example.id] = null;
    console.error(`${example.id}: ${error.message}`);
    process.exitCode = 1;
  }
}

writeFileSync(new URL('../src/sample-answers.json', import.meta.url), JSON.stringify(answers, null, 2) + '\n');
