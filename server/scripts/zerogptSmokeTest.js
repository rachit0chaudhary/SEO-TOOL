import { humaniseBeginner } from '../services/humaniserService.js';
import { detectBeginner } from '../services/detectorService.js';

async function main() {
  const sample =
    'Ride sharing is a smart way to reduce commuting costs while improving sustainability.';

  console.log('--- ZeroGPT HUMANISE (beginner) ---');
  const humanised = await humaniseBeginner({
    text: sample,
    tone: 'conversational',
  });
  console.log('humanisedText:', humanised.humanisedText.slice(0, 220));
  console.log('estimatedCost:', humanised.cost);

  console.log('\n--- ZeroGPT DETECT (beginner) ---');
  const detection = await detectBeginner({ text: sample });
  console.log('detectionScore:', detection.detectionScore);
  console.log('estimatedCost:', detection.cost);
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error('ZeroGPT smoke test failed:', e?.message || e);
  process.exit(1);
});

