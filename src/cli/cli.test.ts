import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './index.js';

const temporaryDirectories: string[] = [];

async function makeProject(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'hundredfold-cli-'));
  temporaryDirectories.push(directory);
  return directory;
}

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })));
});

describe('hundredfold check', () => {
  it('returns 1 for proven findings and prints the numbered proof path', async () => {
    const directory = await makeProject();
    await writeFile(join(directory, 'checkout.js'), 'razorpay.orders.create({ amount: priceInRupees });\n');
    let stdout = '';
    let stderr = '';

    const exitCode = await runCli(['check', directory], {
      cwd: directory,
      stdout: (text) => { stdout += text; },
      stderr: (text) => { stderr += text; },
      isTTY: false,
    });

    expect(exitCode).toBe(1);
    expect(stdout).toContain('checkout.js:1 proven');
    expect(stdout).toMatch(/\n  1\. checkout\.js:1:/);
    expect(stdout).not.toContain('\u001b[');
    expect(stderr).toBe('');
  });

  it('returns 0 when scanned files have no proven finding', async () => {
    const directory = await makeProject();
    await writeFile(join(directory, 'clean.ts'), 'const totalPaise = subtotalPaise + shippingPaise;\n');

    const exitCode = await runCli(['check', directory], {
      cwd: directory,
      stdout: () => undefined,
      stderr: () => undefined,
      isTTY: false,
    });

    expect(exitCode).toBe(0);
  });

  it('returns 2 for a tool error', async () => {
    const directory = await makeProject();
    let stderr = '';

    const exitCode = await runCli(['check', join(directory, 'missing')], {
      cwd: directory,
      stdout: () => undefined,
      stderr: (text) => { stderr += text; },
      isTTY: false,
    });

    expect(exitCode).toBe(2);
    expect(stderr).toContain('Cannot scan');
  });

  it('prints JSON findings and errors in machine-readable form', async () => {
    const directory = await makeProject();
    await writeFile(join(directory, 'issue.jsx'), 'razorpay.orders.create({ amount: priceInRupees });\n');
    let stdout = '';
    let stderr = '';

    const exitCode = await runCli(['check', directory, '--json'], {
      cwd: directory,
      stdout: (text) => { stdout += text; },
      stderr: (text) => { stderr += text; },
      isTTY: false,
    });

    expect(exitCode).toBe(1);
    expect(JSON.parse(stdout)).toMatchObject({
      findings: [{ file: 'issue.jsx', line: 1, verdict: 'proven', message: expect.any(String), path: expect.any(Array) }],
      errors: [],
    });
    expect(stderr).toBe('');
  });

  it('scans supported extensions and skips dependency/build/git directories', async () => {
    const directory = await makeProject();
    await mkdir(join(directory, 'node_modules'), { recursive: true });
    await mkdir(join(directory, 'dist'), { recursive: true });
    await mkdir(join(directory, '.git'), { recursive: true });
    await writeFile(join(directory, 'app.tsx'), 'const amountPaise = 100;');
    await writeFile(join(directory, 'ignored.txt'), 'razorpay.orders.create({ amount: priceInRupees });');
    await writeFile(join(directory, 'node_modules', 'bad.js'), 'razorpay.orders.create({ amount: priceInRupees });');
    await writeFile(join(directory, 'dist', 'bad.ts'), 'razorpay.orders.create({ amount: priceInRupees });');
    await writeFile(join(directory, '.git', 'bad.jsx'), 'razorpay.orders.create({ amount: priceInRupees });');
    let stdout = '';

    await runCli(['check', directory], {
      cwd: directory,
      stdout: (text) => { stdout += text; },
      stderr: () => undefined,
      isTTY: false,
    });

    expect(stdout).not.toContain('node_modules');
    expect(stdout).not.toContain('dist/');
    expect(stdout).not.toContain('.git/');
  });
});
