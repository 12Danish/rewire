#!/usr/bin/env node
/**
 * Starts a free SSH HTTPS tunnel via localhost.run (zero browser warning page,
 * zero account required) to local FastAPI (port 8000) and automatically writes
 * EXPO_PUBLIC_API_URL into apps/mobile/.env.
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ENV_PATH = resolve(process.cwd(), 'apps/mobile/.env');

console.log('Starting HTTPS tunnel (localhost.run) for FastAPI on http://localhost:8000...');
const proc = spawn(
  'ssh',
  [
    '-o',
    'StrictHostKeyChecking=no',
    '-o',
    'ServerAliveInterval=30',
    '-R',
    '80:localhost:8000',
    'nokey@localhost.run',
  ],
  { stdio: ['ignore', 'pipe', 'pipe'] }
);

let saved = false;

function handleOutput(chunk, stream) {
  const text = chunk.toString();
  stream.write(text);

  if (!saved) {
    const match = text.match(/https:\/\/[a-zA-Z0-9-]+\.lhr\.life/);
    if (match) {
      saved = true;
      const url = match[0].trim();
      writeFileSync(ENV_PATH, `EXPO_PUBLIC_API_URL=${url}\n`, 'utf-8');
      console.log(`\nSaved EXPO_PUBLIC_API_URL=${url} to apps/mobile/.env`);
      console.log('Now run in Terminal 3: cd ~/rewire/apps/mobile && npx expo start --tunnel ngrok -c\n');
    }
  }
}

proc.stdout.on('data', (chunk) => handleOutput(chunk, process.stdout));
proc.stderr.on('data', (chunk) => handleOutput(chunk, process.stderr));

proc.on('exit', (code) => {
  process.exit(code ?? 0);
});
