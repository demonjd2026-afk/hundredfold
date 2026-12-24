import { readdir, readFile } from 'node:fs/promises';
import { extname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { analyze } from '../engine/index.js';
import type { Finding } from '../engine/index.js';

const supportedExtensions = new Set(['.js', '.jsx', '.ts', '.tsx']);
const skippedDirectories = new Set(['node_modules', 'dist', '.git']);

type JsonFinding = Finding & { file: string; line: number };

interface CliOptions {
  cwd?: string;
  stdout?: (text: string) => void;
  stderr?: (text: string) => void;
  isTTY?: boolean;
}

export async function runCli(args: string[], options: CliOptions = {}): Promise<number> {
  const cwd = options.cwd ?? process.cwd();
  const writeOut = options.stdout ?? ((text: string) => process.stdout.write(text));
  const writeError = options.stderr ?? ((text: string) => process.stderr.write(text));
  const json = args.includes('--json');
  const commandArgs = args.filter((arg) => arg !== '--json');

  if (commandArgs.length !== 2 || commandArgs[0] !== 'check') {
    return fail('Usage: hundredfold check <path> [--json]', json, writeError, writeOut);
  }

  const target = resolve(cwd, commandArgs[1]!);
  let files: string[];
  try {
    files = await collectFiles(target);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return fail(`Cannot scan ${commandArgs[1]}: ${message}`, json, writeError, writeOut);
  }

  const results: JsonFinding[] = [];
  const errors: Array<{ file: string; error: string }> = [];

  for (const file of files) {
    let source: string;
    try {
      source = await readFile(file, 'utf8');
    } catch (error) {
      errors.push({ file: relative(cwd, file), error: error instanceof Error ? error.message : String(error) });
      continue;
    }

    const analysis = analyze(source);
    if (analysis.error) {
      errors.push({ file: relative(cwd, file), error: analysis.error });
      continue;
    }

    for (const finding of analysis.findings) {
      const location = finding.path.at(-1);
      results.push({ ...finding, file: relative(cwd, file), line: location?.line ?? 1 });
    }
  }

  if (json) {
    writeOut(`${JSON.stringify({ findings: results, errors }, null, 2)}\n`);
  } else {
    const color = options.isTTY ?? Boolean(process.stdout.isTTY);
    for (const { file, line, verdict, message, path } of results) {
      const label = color ? colorVerdict(verdict) : verdict;
      writeOut(`${file}:${line} ${label} ${message}\n`);
      path.forEach((step, index) => {
        writeOut(`  ${index + 1}. ${file}:${step.line}:${step.column + 1} ${step.code}\n`);
      });
    }
    for (const entry of errors) writeError(`${entry.file}: error: ${entry.error}\n`);
    if (results.length === 0 && errors.length === 0) writeOut('No findings.\n');
  }

  return errors.length > 0 ? 2 : results.some((finding) => finding.verdict === 'proven') ? 1 : 0;
}

async function collectFiles(target: string): Promise<string[]> {
  const entries = await readdir(target, { withFileTypes: true }).catch(async (error: unknown) => {
    if ((error as NodeJS.ErrnoException).code !== 'ENOTDIR') throw error;
    return null;
  });

  if (entries === null) {
    if (!supportedExtensions.has(extname(target).toLowerCase())) return [];
    return [target];
  }

  const files: string[] = [];
  async function visit(directory: string, children: NonNullable<typeof entries>): Promise<void> {
    for (const child of children) {
      if (child.isDirectory()) {
        if (!skippedDirectories.has(child.name)) {
          const nested = await readdir(join(directory, child.name), { withFileTypes: true });
          await visit(join(directory, child.name), nested);
        }
      } else if (child.isFile() && supportedExtensions.has(extname(child.name).toLowerCase())) {
        files.push(join(directory, child.name));
      }
    }
  }
  await visit(target, entries);
  return files.sort();
}

function fail(message: string, json: boolean, writeError: (text: string) => void, writeOut: (text: string) => void): number {
  if (json) writeOut(`${JSON.stringify({ findings: [], errors: [{ error: message }] }, null, 2)}\n`);
  else writeError(`${message}\n`);
  return 2;
}

function colorVerdict(verdict: Finding['verdict']): string {
  const color = verdict === 'proven' ? '\u001b[31m' : verdict === 'possible' ? '\u001b[33m' : '\u001b[36m';
  return `${color}${verdict}\u001b[0m`;
}

const invokedPath = process.argv[1];
if (invokedPath && import.meta.url === pathToFileURL(resolve(invokedPath)).href) {
  process.exitCode = await runCli(process.argv.slice(2));
}
