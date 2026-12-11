import { checkHeadline } from '../src/rules.mjs';

try {
  let headline = process.argv.slice(2).join(' ');
  if (!headline && !process.stdin.isTTY) {
    process.stdin.setEncoding('utf8');
    for await (const chunk of process.stdin) headline += chunk;
    headline = headline.replace(/\r?\n$/, '');
  }
  process.stdout.write(JSON.stringify(checkHeadline(headline), null, 2) + '\n');
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
