#!/usr/bin/env node
/**
 * Starts a free public tunnel to local FastAPI (port 8000) and automatically
 * writes EXPO_PUBLIC_API_URL into apps/mobile/.env so Expo Go on your phone
 * connects to FastAPI with zero manual config.
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ENV_PATH = resolve(process.cwd(), 'apps/mobile/.env');

console.log('Starting tunnel for FastAPI (http://localhost:8000)...');
const lt = spawn('npx', ['-y', 'localtunnel', '--port', '8000'], {
  stdio: ['ignore', 'pipe', 'inherit'],
});

lt.stdout.on('data', (chunk) => {
  const text = chunk.toString();
  process.stdout.write(text);

  const match = text.match(/https:\/\/[^\s]+/);
  if (match) {
    const url = match[0].trim();
    writeFileSync(ENV_PATH, `EXPO_PUBLIC_API_URL=${url}\n`, 'utf-8');
    console.log(`\nSaved EXPO_PUBLIC_API_URL=${url} to apps/mobile/.env`);
    console.log('Now run in another terminal: cd ~/rewire/apps/mobile && npx expo start --tunnel ngrok -c\n');
  }
});

lt.on('exit', (code) => {
  process.exit(code ?? 0);
});
