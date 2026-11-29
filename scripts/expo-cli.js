#!/usr/bin/env node
const { spawn } = require('child_process');

const expoCliPath = require.resolve('expo/bin/cli');
const existingNodeOptions = process.env.NODE_OPTIONS || '';
const nodeOptions = existingNodeOptions.includes('--use-system-ca')
  ? existingNodeOptions
  : [existingNodeOptions, '--use-system-ca'].filter(Boolean).join(' ');

const child = spawn(process.execPath, [expoCliPath, ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_OPTIONS: nodeOptions,
  },
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exit(code ?? 0);
  }
});
