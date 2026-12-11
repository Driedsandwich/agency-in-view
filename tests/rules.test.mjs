import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { examples } from '../src/examples.mjs';
import { parseFindings, reviewHeadline } from '../src/prompt.mjs';
import { checkHeadline, HEADLINE_LIMIT } from '../src/rules.mjs';

test('flags explicit passive voice with no stated actor', () => {
  const { findings } = checkHeadline(examples[0].headline);
  assert.deepEqual(findings.map(({ kind, quote }) => [kind, quote]), [['actor-omitted', 'was grabbed']]);
});

test('flags both issues in document order and offers a narrow rule-based edit', () => {
  const { findings, suggestedRewrite } = checkHeadline(examples[1].headline);
  assert.deepEqual(findings.map(({ kind, quote }) => [kind, quote]), [
    ['actor-omitted', 'was pushed'], ['blame-framing', 'because of her outfit'],
  ]);
  assert.equal(suggestedRewrite, 'A student was pushed after class');
  assert.equal(checkHeadline('A witness denied a student was pushed because of her outfit').suggestedRewrite, null);
});

test('does not treat clothing mentioned in ordinary coverage as blame', () => {
  assert.equal(checkHeadline('A student wears her outfit to rehearsal').findings.length, 0);
  assert.equal(checkHeadline('A visitor pushed a student wearing a red skirt').findings.length, 0);
});

test('keeps a passive clause with a named actor and a clear attributed active headline unflagged', () => {
  assert.equal(checkHeadline('A student was grabbed by a visitor near the set').findings.length, 0);
  assert.equal(checkHeadline(examples[2].headline).findings.length, 0);
});

test('recognizes a dropped auxiliary without matching a clear active clause', () => {
  assert.equal(checkHeadline('Girl threatened near the rehearsal room').findings[0].quote, 'threatened');
  assert.deepEqual(checkHeadline('Girl threatened a visitor near the rehearsal room').findings, []);
});

test('returns trimmed text with end-exclusive UTF-16 quote offsets', () => {
  const result = checkHeadline('  📰 A girl was allegedly shoved beside a doorway  ');
  const [finding] = result.findings;
  assert.equal(result.offsetUnit, 'UTF-16 code units');
  assert.equal(finding.start, 10);
  assert.equal(result.headline.slice(finding.start, finding.end), 'was allegedly shoved');
});

test('rejects empty, oversized and non-string inputs', () => {
  for (const value of ['', '   ', null, {}, 'x'.repeat(HEADLINE_LIMIT + 1)]) {
    assert.throws(() => checkHeadline(value), TypeError);
  }
  assert.equal(checkHeadline('x'.repeat(HEADLINE_LIMIT)).headline.length, HEADLINE_LIMIT);
});

test('keeps only model evidence that quotes a multiword span from the input', () => {
  const headline = examples[0].headline;
  assert.deepEqual(parseFindings('{"actor":"was grabbed","blame":"not in the input"}', headline), [
    { kind: 'actor-omitted', quote: 'was grabbed' },
  ]);
  assert.deepEqual(parseFindings('{"actor":"student","blame":"outside the school gym"}', headline), []);
  assert.deepEqual(parseFindings('{"actor":"grabbed a student","blame":""}', examples[2].headline), []);
  assert.throws(() => parseFindings('{"actor":true,"blame":""}', headline));
});

test('passes the rewrite to the translation task and rejects an unusable translation', async () => {
  const rewrite = 'Someone grabbed a student outside the school gym';
  const jobs = [];
  const result = await reviewHeadline(checkHeadline(examples[0].headline), async (job) => {
    jobs.push(job);
    if (jobs.length === 1) return rewrite;
    if (jobs.length === 2) return '何者かが学校の体育館の外で生徒をつかんだ';
    return '{"actor":"was grabbed","blame":""}';
  });
  assert.ok(jobs[1].user.includes(rewrite));
  assert.equal(result.findings[0].quote, 'was grabbed');
  await assert.rejects(reviewHeadline(checkHeadline(examples[0].headline), async () => rewrite));
});

test('each CPU example has a stored answer or an explicit missing fixture', () => {
  const answers = JSON.parse(readFileSync(new URL('../src/sample-answers.json', import.meta.url), 'utf8'));
  for (const { id, headline } of examples) {
    assert.ok(Object.hasOwn(answers, id));
    if (!answers[id]) continue;
    assert.match(answers[id].rewrite, /[a-z]/i);
    assert.match(answers[id].translation, /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u);
    for (const { quote } of answers[id].findings) assert.ok(headline.includes(quote));
  }
});

test('CLI uses the identical checker for arguments and stdin', () => {
  const input = examples[0].headline;
  const args = ['scripts/check-headline.mjs'];
  assert.deepEqual(JSON.parse(execFileSync(process.execPath, [...args, input], { encoding: 'utf8' })), checkHeadline(input));
  assert.deepEqual(JSON.parse(execFileSync(process.execPath, args, { input: input + '\n', encoding: 'utf8' })), checkHeadline(input));
  assert.equal(spawnSync(process.execPath, args, { input: ' \n' }).status, 2);
});

test('MCP stdio registers and returns the same structured result', async () => {
  const client = new Client({ name: 'integration-check', version: '1.0.0' });
  try {
    await client.connect(new StdioClientTransport({ command: process.execPath, args: ['scripts/mcp.mjs'] }));
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map(({ name }) => name), ['check_headline']);
    const headline = examples[1].headline;
    const reply = await client.callTool({ name: 'check_headline', arguments: { headline } });
    assert.deepEqual(reply.structuredContent, checkHeadline(headline));
  } finally {
    await client.close();
  }
});
