# Agency in View

**Advocacy & Social Impact**

When an English headline about harm to women or girls leaves out who acted, readers may see the person affected while missing the action. Wording that presents her clothes or choices as a cause can shift responsibility. Agency in View gives student readers and campus newsroom writers an editing desk to spot those choices, consider a rewrite, and read a Japanese translation alongside it.

## Try it in 30 seconds

1. Open [Agency in View](https://driedsandwich.github.io/agency-in-view/) and press **Try an example headline** at the top of the page. The page scrolls to **Editorial review**, where the summary gives the number of wording cues above the marked headline and suggested rewrite.
2. Under **Examples**, choose **Blame framing** and press **Load example** to open its review. Look for the separate clothing cue.
3. Press **Clear**, enter an anonymized English headline of up to 280 characters and press **Check headline**. Sample mode checks your wording immediately. Press **Enable local AI** to generate a rewrite and Japanese translation for your own draft on a browser with WebGPU support. The first download is about 870 MB for the model, plus files needed to run it.

The page is free to use. The app never sends your draft or review off the device. Both stay in browser memory and are cleared when you press **Clear** or close or reload the tab. The privacy panel has a separate control for deleting the downloaded model. Model downloads are the only third-party connections. No account, external inference, analytics, ads or remote fonts.

**Copy review** puts the review on your clipboard. **Download review** saves a plain-text file on your device. Both include the checked headline, wording findings, and the rewrite and Japanese translation when available. Your device manages clipboard copies and downloaded files after you close the tab.

## How it works

- **Rules** look for English passive phrases without a stated actor and a small set of causal blame patterns. They return exact quotes, spans and rewrite guidance. For a simple headline ending in a clothing-cause phrase, they also return a provisional rewrite that can feed the model. The browser, CLI and MCP server import the same module.
- **Local AI** runs inside a dedicated browser Worker. WebLLM loads a prebuilt model from its catalog after you enable it. The model generates a rewrite and a Japanese translation in separate passes and can flag additional framing cues. The UI accepts model evidence only when the phrase appears in the submitted headline.
- **Sample mode** stays visible while the model is optional, loading or unavailable. Examples show bundled CPU-generated replies. The draft checker continues to run locally and shows rule findings for custom inputs. The first sample load has no model download.

## Model and sample provenance

Selected **Qwen2.5-1.5B-Instruct-q4f16_1-MLC** from the WebLLM 0.2.89 catalog for its compact multilingual instruction-tuned model and the CPU example results. Screened out **Qwen3.5-0.8B-q4f16_1-MLC** after trial outputs changed the Japanese meaning, and **Qwen3.5-2B-q4f16_1-MLC** for its higher memory budget. [WebLLM catalog](https://webllm.mlc.ai/models/) · [Qwen model card](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct)

The browser model is 1.5B parameters with 4-bit weights. Its catalog estimate is about 1.63 GB of GPU memory (1,629.75 MB in the catalog). The published parameter shards total 868,547,584 bytes. Downloads also include the tokenizer and runtime. The app requests a 2,048-token context and requires WebGPU with `shader-f16`. Model files are retained in the browser cache. [Pinned browser-model revision](https://huggingface.co/mlc-ai/Qwen2.5-1.5B-Instruct-q4f16_1-MLC/tree/9bd564b064631febf14deadcac492efb761d60c3)

### Regenerate Sample mode replies

The committed [sample answers](src/sample-answers.json) were generated on a CPU with llama.cpp **b13146**. The official Qwen GGUF and the WebLLM MLC format are quantizations of **Qwen/Qwen2.5-1.5B-Instruct**. Their numeric outputs can differ. The generator uses the app's same prompts, a ChatML wrapper, no GPU layers, temperature 0 and seed 42. An example whose model output is unavailable shows empty rewrite and translation fields. [llama.cpp release](https://github.com/ggml-org/llama.cpp/releases/tag/b13146) · [Official Qwen GGUF](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/tree/91cad51170dc346986eccefdc2dd33a9da36ead9)

```sh
curl -fL 'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/91cad51170dc346986eccefdc2dd33a9da36ead9/qwen2.5-1.5b-instruct-q4_k_m.gguf' \
  -o /path/to/qwen2.5-1.5b-instruct-q4_k_m.gguf
node scripts/generate-samples.mjs /path/to/llama-completion /path/to/qwen2.5-1.5b-instruct-q4_k_m.gguf
npm run build
```

The GGUF SHA-256 is `6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e`. Evaluate the regenerated sentences for faithful meaning before distributing them. The weight files and CPU runtime are kept out of the source bundle.

## Run and deploy

Use Node.js 22.12 or later. From the source directory:

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

`npm run build` type-checks the TypeScript (`tsc --noEmit`) before Vite builds the site.

`dist/` is the static site generated by `npm run build`. It can be served by any static HTTPS host. Vite uses relative asset URLs so the app also works at `/<repo-name>/`. To publish after review, push the source to your chosen repository, set **Settings → Pages → Source** to **GitHub Actions**, and manually run **Build and deploy Agency in View** from the Actions tab. The workflow tests, builds and uploads `dist/`. [GitHub Pages custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

```sh
npx playwright install chromium
npm run test:e2e
```

The Playwright suite serves `dist/` under `/agency-in-view/`. Set `SAVE_SCREENS=1` to save its desktop and phone screenshots.

## Local JSON tools

```sh
node scripts/check-headline.mjs 'A student was grabbed outside the school gym'
printf '%s\n' 'A student was grabbed outside the school gym' | node scripts/check-headline.mjs
```

The CLI emits a JSON object containing the trimmed headline, the offset unit and any findings. Offsets are zero-based UTF-16 code units, with an inclusive start and an exclusive end. Each finding includes a kind, quote and editorial rewrite guidance. The optional `suggestedRewrite` is a provisional edit for a narrow pattern and is `null` when the checker has no edit. The model-based rewrite and translation are available through the browser.

For an MCP client, run `npm ci`, then register a stdio server with command `node` and an absolute path to `scripts/mcp.mjs` as its only argument. Tool name: `check_headline`. Pass `{"headline":"A student was grabbed outside the school gym"}`. The tool returns the same structured JSON as the CLI. The root [llms.txt](public/llms.txt) and [agent.json](public/agent.json) describe both local interfaces.

## Limits and disclosures

This project is an editorial aid. The rules cover a narrow set of English headline forms and can miss context. The model can misread a headline, alter attribution or produce a flawed translation, and a highlighted phrase can be appropriate in its full context. Verify each suggestion against the source and keep uncertainty where it belongs. This app makes no diagnosis, legal recommendation, fact verification or safety guarantee. The app provides sample headlines and a sample news clipping. Use anonymized text and omit personal and health details.

AI tools were used to design, implement and test the entry. Codex assisted with the code, docs and tests. OpenAI image generation produced the design studies. Qwen is used for local runtime generation and was run locally on a CPU to produce the bundled model examples.

## Submission description

Agency in View helps students and campus newsrooms spot English headline wording that hides who acted or frames women and girls as responsible for harm. One click opens a sample clipping and marks the wording at issue. Readers can compare it with an English rewrite and Japanese translation, then check their own anonymized headline. Rules run on any device and an optional browser-local model can provide more editorial cues and new suggestions. The app is free and keeps draft text on the device. The same deterministic checker is available as a local CLI and MCP tool.

See [DEMO_SCRIPT.md](DEMO_SCRIPT.md) for the English narration and capture plan and [DESIGN.md](DESIGN.md) for the design studies.

## Licenses

| Component | License |
| --- | --- |
| Agency in View source and documentation | [MIT](LICENSE) |
| Qwen2.5-1.5B-Instruct and official GGUF | [Apache-2.0](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/blob/main/LICENSE) |
| WebLLM, Web Runtime, tokenizers and XGrammar | [Apache-2.0](public/WEBLLM-LICENSE.txt) |
| llama.cpp, used for offline fixture generation | [MIT](https://github.com/ggml-org/llama.cpp/blob/b13146/LICENSE) |
| Vite | [MIT](https://github.com/vitejs/vite/blob/main/LICENSE) |
| TypeScript and Playwright | [Apache-2.0](https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt) · [Apache-2.0](https://github.com/microsoft/playwright/blob/main/LICENSE) |
| MCP TypeScript SDK and Zod | [MIT](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/LICENSE) · [MIT](https://github.com/colinhacks/zod/blob/main/LICENSE) |
