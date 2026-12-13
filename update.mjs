import fs from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { fileURLToPath } from 'node:url';

const UPI_ID_REGEX = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
const PLACEHOLDER_UPI_ID = 'REPLACE@upi';

function todayLabel() {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(new Date());
}

function parseNonNegativeInt(raw, label) {
  const cleaned = String(raw).replace(/,/g, '').trim();
  if (!/^[0-9]+$/.test(cleaned)) {
    throw new Error(`${label} must be a whole number (0 or greater).`);
  }
  return Number(cleaned);
}

function validateUpi(raw) {
  const trimmed = String(raw).trim();
  if (!trimmed || trimmed === PLACEHOLDER_UPI_ID || !UPI_ID_REGEX.test(trimmed)) {
    throw new Error(`Invalid UPI ID "${trimmed}". Expected something like name@bankhandle.`);
  }
  return trimmed;
}

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--upi' && argv[i + 1]) opts.upi = argv[++i];
    else if (arg === '--raised' && argv[i + 1]) opts.raised = argv[++i];
    else if (arg === '--supporters' && argv[i + 1]) opts.supporters = argv[++i];
    else if (arg === '--update' && argv[i + 1]) opts.update = argv[++i];
    else if (arg === '--date' && argv[i + 1]) opts.date = argv[++i];
    else if (arg === '--help' || arg === '-h') opts.help = true;
  }
  return opts;
}

async function run() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(
      'Usage: node update.mjs [--upi id@bank] [--raised 1500] [--supporters 3] [--update "Message"] [--date "12 Dec 2026"]\n' +
      'Run with no flags for interactive prompts.'
    );
    return;
  }

  const dir = path.dirname(fileURLToPath(import.meta.url));
  const configPath = path.join(dir, 'config.js');
  const { default: current } = await import(`./config.js?t=${Date.now()}`);
  const next = structuredClone(current);

  const hasFlags = args.upi !== undefined || args.raised !== undefined || args.supporters !== undefined || args.update !== undefined;

  if (hasFlags) {
    if (args.upi !== undefined) next.upiId = validateUpi(args.upi);
    if (args.raised !== undefined) next.raisedRupees = parseNonNegativeInt(args.raised, 'raisedRupees');
    if (args.supporters !== undefined) next.supporters = parseNonNegativeInt(args.supporters, 'supporters');
    if (args.update !== undefined && args.update.trim()) {
      next.updates = Array.isArray(next.updates) ? next.updates : [];
      next.updates.push({
        date: (args.date || todayLabel()).trim(),
        text: args.update.trim()
      });
    }
  } else {
    const rl = readline.createInterface({ input, output });
    try {
      console.log('\nUpdate config.js (press Enter to keep the current value)\n');

      const upiAns = await rl.question(`UPI ID [${next.upiId}]: `);
      if (upiAns.trim()) next.upiId = validateUpi(upiAns);

      const raisedAns = await rl.question(`Raised rupees [${next.raisedRupees}]: `);
      if (raisedAns.trim()) next.raisedRupees = parseNonNegativeInt(raisedAns, 'raisedRupees');

      const supportersAns = await rl.question(`Supporters count [${next.supporters}]: `);
      if (supportersAns.trim()) next.supporters = parseNonNegativeInt(supportersAns, 'supporters');

      const updateText = await rl.question('New update text (leave blank to skip): ');
      if (updateText.trim()) {
        const defaultDate = todayLabel();
        const updateDate = await rl.question(`Update date [${defaultDate}]: `);
        next.updates = Array.isArray(next.updates) ? next.updates : [];
        next.updates.push({
          date: updateDate.trim() || defaultDate,
          text: updateText.trim()
        });
      }
    } finally {
      rl.close();
    }
  }

  const content = `export default ${JSON.stringify(next, null, 2)};\n`;
  await fs.writeFile(configPath, content, 'utf8');
  console.log('\nUpdated config.js:');
  console.log(`- upiId: ${next.upiId}`);
  console.log(`- raisedRupees: ${next.raisedRupees}`);
  console.log(`- supporters: ${next.supporters}`);
  console.log(`- updates: ${next.updates.length}`);
}

run().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exitCode = 1;
});
