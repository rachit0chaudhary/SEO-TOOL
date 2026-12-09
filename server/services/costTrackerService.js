export function computeClaudeCost({ inputTokens = 0, outputTokens = 0 }) {
  const input = Number(inputTokens) || 0;
  const output = Number(outputTokens) || 0;

  // Defaults to 0 unless configured. Set these in server/.env if you want exact accounting.
  // Values represent USD per 1K tokens.
  const inPer1k = Number(process.env.CLAUDE_INPUT_USD_PER_1K || 0);
  const outPer1k = Number(process.env.CLAUDE_OUTPUT_USD_PER_1K || 0);

  const cost = (input / 1000) * inPer1k + (output / 1000) * outPer1k;
  return Number(cost.toFixed(6));
}

