import { checkHeadline, HEADLINE_LIMIT, kinds } from './rules.mjs';
import { examples } from './examples.mjs';
import sampleAnswers from './sample-answers.json';
import type { ModelRequest, ModelResponse, Suggestion } from './model-contract';

function get<T extends HTMLElement>(id: string) {
  return document.getElementById(id) as T;
}

const input = get<HTMLTextAreaElement>('headline');
const exampleSelect = get<HTMLSelectElement>('example-select');
const loadExample = get<HTMLButtonElement>('load-example');
const check = get<HTMLButtonElement>('check');
const clear = get<HTMLButtonElement>('clear');
const modeLabel = get('mode-label');
const modeDetail = get('mode-detail');
const modeAction = get('mode-action');
const aiDetail = get('ai-detail');
const sampleModeDetail = modeDetail.textContent;
const enableAIDetail = aiDetail.textContent;
const enable = get<HTMLButtonElement>('enable-ai');
const remove = get<HTMLButtonElement>('remove-ai');
const progress = get<HTMLProgressElement>('model-progress');
const reviewPane = get('review-pane');
const reviewTitle = get('review-title');
const reviewStatus = get('review-status');
const sourceLabel = get('result-source');
const emptyReview = get('empty-review');
const reviewBody = get('review');
const answerNote = get('answer-note');
const rewrite = get('rewrite');
const translation = get('translation');
const marked = get('marked-headline');
const findingsBox = get('findings');
const copyReview = get<HTMLButtonElement>('copy-review');
const downloadReview = get<HTMLButtonElement>('download-review');
const copyStatus = get('copy-status');
const storageStatus = get('storage-status');

type Check = ReturnType<typeof checkHeadline>;
type Finding = Check['findings'][number] & { source: 'Rule' | 'Model' };
type ModelState = 'idle' | 'loading' | 'ready' | 'removing';
type Output = {
  check: Check;
  sample?: typeof examples[number];
  suggestion?: Suggestion | null;
  pending?: boolean;
  failed?: boolean;
};

let state: ModelState = 'idle';
let gpuUnavailable = !navigator.gpu;
let loadFailed = false;
let worker: Worker | undefined;
let revision = 0;
let active: number | undefined;
let output: Output | undefined;

for (const example of examples) {
  exampleSelect.add(new Option(example.label, example.id));
}

function updateControls() {
  get('character-count').textContent = `${input.value.length} / ${HEADLINE_LIMIT}`;
  check.disabled = !input.value.trim() || active !== undefined;
  clear.disabled = !input.value && !output;
  loadExample.disabled = !exampleSelect.value;
  enable.disabled = gpuUnavailable || state !== 'idle';
  modeAction.hidden = state === 'ready';
  copyReview.disabled = downloadReview.disabled = !output || Boolean(output.pending);
  remove.disabled = state === 'loading' || state === 'removing' || active !== undefined;
  progress.hidden = state !== 'loading';
}

function updateMode() {
  modeLabel.textContent = state === 'ready' ? 'Local AI mode' : 'Sample mode';
  modeLabel.classList.toggle('live', state === 'ready');
  modeDetail.textContent = state === 'ready'
    ? 'Check your headline and get a rewrite and Japanese translation on this device.'
    : sampleModeDetail;
  const messages = {
    idle: gpuUnavailable ? 'This browser lacks the support local AI needs (WebGPU).' :
      loadFailed ? 'Local AI could not start. You can retry.' : enableAIDetail,
    loading: 'Starting local AI. You can keep checking headlines.',
    ready: '',
    removing: 'Removing the downloaded model.',
  };
  aiDetail.textContent = messages[state];
  enable.textContent = gpuUnavailable ? 'Local AI unavailable' : loadFailed ? 'Retry local AI' : 'Enable local AI';
  updateControls();
}

function combineFindings(checked: Check, suggestion?: Suggestion | null): Finding[] {
  const findings: Finding[] = checked.findings.map((finding) => ({ ...finding, source: 'Rule' }));
  for (const finding of suggestion?.findings ?? []) {
    const start = checked.headline.indexOf(finding.quote);
    const end = start + finding.quote.length;
    const overlaps = findings.some((existing) =>
      existing.kind === finding.kind && start < existing.end && end > existing.start);
    if (start >= 0 && !overlaps) findings.push({
      ...finding, start, end, source: 'Model', guidance: kinds[finding.kind].guidance,
    });
  }
  return findings.sort((left, right) => left.start - right.start);
}

function renderMarked(headline: string, findings: Finding[]) {
  const ranges: { start: number; end: number }[] = [];
  for (const finding of findings) {
    const previous = ranges.at(-1);
    if (previous && finding.start < previous.end) previous.end = Math.max(previous.end, finding.end);
    else ranges.push({ start: finding.start, end: finding.end });
  }

  marked.replaceChildren();
  let cursor = 0;
  for (const range of ranges) {
    const indicator = document.createElement('mark');
    indicator.textContent = headline.slice(range.start, range.end);
    marked.append(headline.slice(cursor, range.start), indicator);
    cursor = range.end;
  }
  marked.append(headline.slice(cursor));
}

function renderFindings(findings: Finding[]) {
  findingsBox.replaceChildren();
  if (!findings.length) {
    const message = document.createElement('p');
    message.className = 'no-findings';
    message.textContent = 'No wording cues flagged. Check the framing against the source.';
    findingsBox.append(message);
    return;
  }

  const list = document.createElement('ul');
  list.className = 'findings-list';
  for (const finding of findings) {
    const item = document.createElement('li');
    const heading = document.createElement('span');
    const source = document.createElement('span');
    const guidance = document.createElement('p');
    heading.className = 'finding-title';
    source.className = 'finding-source';
    heading.textContent = kinds[finding.kind].label;
    source.textContent = finding.source;
    guidance.textContent = finding.guidance;
    item.append(heading, source, guidance);
    list.append(item);
  }
  findingsBox.append(list);
}

function renderOutput(message?: string) {
  emptyReview.hidden = Boolean(output);
  reviewBody.hidden = !output;
  sourceLabel.hidden = !output;
  reviewStatus.classList.toggle('sr-only', !output);
  copyStatus.textContent = '';
  if (!output) {
    marked.replaceChildren();
    findingsBox.replaceChildren();
    rewrite.textContent = '';
    translation.textContent = '';
    answerNote.textContent = '';
    answerNote.hidden = true;
    sourceLabel.textContent = '';
    reviewStatus.textContent = message ?? '';
    updateControls();
    return;
  }

  const { check: checked, sample, suggestion, pending, failed } = output;
  const findings = combineFindings(checked, suggestion);
  renderMarked(checked.headline, findings);
  renderFindings(findings);

  sourceLabel.textContent = sample ? (suggestion ? 'Sample answer' : 'Fictional example') : suggestion ? 'On-device AI' : 'Wording check';
  rewrite.textContent = suggestion?.rewrite ?? '—';
  translation.textContent = suggestion?.translation ?? '—';
  answerNote.textContent = pending ? 'Generating a rewrite and translation on this device…' :
    sample && !suggestion ? 'Sample answer unavailable.' :
    failed ? 'The local model could not produce a usable answer. You can check the draft again.' :
    suggestion ? 'Review the wording and translation against the source.' :
    'A rewrite and Japanese translation for your draft require local AI.';
  answerNote.hidden = false;
  const count = `${findings.length} wording ${findings.length === 1 ? 'cue' : 'cues'} flagged.`;
  const next = pending ? 'Preparing suggestions…' : suggestion ? 'Rewrite below.' : 'See details below.';
  reviewStatus.textContent = `${count} ${next}`;
  updateControls();
}

function reviewText({ check: checked, suggestion }: Output) {
  const findings = combineFindings(checked, suggestion);
  const notes = findings.map((finding) =>
    `- ${kinds[finding.kind].label} (${finding.source}): “${finding.quote}”\n  ${finding.guidance}`);
  const sections = [
    `Checked headline\n${checked.headline}`,
    `Wording findings\n${notes.join('\n') || 'No wording cues flagged.'}`,
  ];
  if (suggestion) {
    sections.push(`Suggested rewrite\n${suggestion.rewrite}`, `Japanese translation\n${suggestion.translation}`);
  }
  return `${sections.join('\n\n')}\n`;
}

function post(request: ModelRequest) {
  worker?.postMessage(request);
}

function clearOutput(message?: string) {
  revision += 1;
  if (active !== undefined) post({ action: 'interrupt' });
  output = undefined;
  renderOutput(message);
}

function revealReview() {
  reviewTitle.focus({ preventScroll: true });
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  reviewPane.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'instant' : 'smooth' });
}

function openExample(example: typeof examples[number]) {
  revision += 1;
  if (active !== undefined) post({ action: 'interrupt' });
  exampleSelect.value = example.id;
  input.value = example.headline;
  const suggestion = (sampleAnswers as Record<string, Suggestion | null>)[example.id] ?? null;
  output = { check: checkHeadline(example.headline), sample: example, suggestion };
  renderOutput();
  revealReview();
}

function finishRemoval(success: boolean) {
  worker?.terminate();
  worker = undefined;
  state = 'idle';
  storageStatus.textContent = success ? 'Downloaded model removed.' : 'Could not remove the model. Please retry.';
  updateMode();
}

function modelError() {
  if (state === 'removing') {
    finishRemoval(false);
    return;
  }
  if (active !== undefined && active === revision && output) {
    output = { ...output, pending: false, failed: true };
  }
  worker?.terminate();
  worker = undefined;
  active = undefined;
  state = 'idle';
  loadFailed = true;
  updateMode();
  renderOutput();
}

function useWorker() {
  if (worker) return;
  worker = new Worker(new URL('./model-worker.ts', import.meta.url), { type: 'module' });
  worker.addEventListener('error', (event) => {
    event.preventDefault();
    modelError();
  });
  worker.addEventListener('message', ({ data }: MessageEvent<ModelResponse>) => {
    switch (data.action) {
      case 'progress':
        if (Number.isFinite(data.progress)) progress.value = Math.round(100 * data.progress);
        break;
      case 'loaded':
        state = 'ready';
        loadFailed = false;
        updateMode();
        break;
      case 'load-failed':
        modelError();
        break;
      case 'reviewed':
        if (data.id === active) active = undefined;
        if (data.id === revision && output) {
          output = { ...output, pending: false, failed: !data.suggestion, suggestion: data.suggestion };
          renderOutput();
        } else {
          updateControls();
        }
        break;
      case 'removed':
      case 'remove-failed':
        finishRemoval(data.action === 'removed');
        break;
    }
  });
}

enable.addEventListener('click', async () => {
  if (state !== 'idle' || gpuUnavailable) return;
  state = 'loading';
  progress.removeAttribute('value');
  storageStatus.textContent = '';
  updateMode();
  try {
    const adapter = await navigator.gpu?.requestAdapter();
    if (!adapter?.features.has('shader-f16')) {
      gpuUnavailable = true;
      state = 'idle';
      updateMode();
      return;
    }
    useWorker();
    post({ action: 'load' });
  } catch {
    modelError();
  }
});

remove.addEventListener('click', () => {
  state = 'removing';
  loadFailed = false;
  storageStatus.textContent = '';
  updateMode();
  try {
    useWorker();
    post({ action: 'remove' });
  } catch {
    finishRemoval(false);
  }
});

get('try-example').addEventListener('click', () => openExample(examples[0]));
exampleSelect.addEventListener('change', updateControls);
loadExample.addEventListener('click', () => {
  const example = examples.find(({ id }) => id === exampleSelect.value);
  if (example) openExample(example);
});

input.addEventListener('input', () => {
  exampleSelect.value = '';
  clearOutput();
});

get('draft-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (check.disabled) return;
  const result = checkHeadline(input.value);
  const sample = examples.find(({ headline }) => headline === result.headline);
  if (state !== 'ready' && sample) {
    openExample(sample);
    return;
  }
  revision += 1;
  output = { check: result, pending: state === 'ready' };
  if (output.pending) {
    active = revision;
    post({ action: 'review', id: revision, headline: result.headline });
  }
  renderOutput();
  revealReview();
});

clear.addEventListener('click', () => {
  input.value = '';
  exampleSelect.value = '';
  clearOutput('Draft and editorial review cleared.');
  input.focus({ preventScroll: true });
});

copyReview.addEventListener('click', async () => {
  const current = output;
  if (!current || current.pending) return;
  copyStatus.textContent = '';
  try {
    await navigator.clipboard.writeText(reviewText(current));
    if (output === current) copyStatus.textContent = 'Review copied to your clipboard.';
  } catch {
    if (output === current) copyStatus.textContent = 'Could not copy the review. You can download it instead.';
  }
});

downloadReview.addEventListener('click', () => {
  if (!output || output.pending) return;
  const url = URL.createObjectURL(new Blob([reviewText(output)], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'agency-in-view-review.txt';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

updateMode();
