#!/usr/bin/env node
/* serve.mjs — a static server for local preview: `npm start` then open the printed URL. */
import { serve } from '../tests/lib/server.mjs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT || 4173);
const { url } = await serve(ROOT, port);
console.log(`serving ${ROOT}\n  ${url}`);
