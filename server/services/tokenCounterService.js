function getApiKey() {
  if (!process.env.ANTHROPIC_API_KEY) {
    const err = new Error('Missing ANTHROPIC_API_KEY');
    err.statusCode = 500;
    throw err;
  }
  return process.env.ANTHROPIC_API_KEY;
}

function getModel() {
  return process.env.CLAUDE_MODEL || 'claude-sonnet-4-20250514';
}

export async function countClaudeInputTokens({ system, messages }) {
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages/count_tokens', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01',
        'X-Api-Key': getApiKey(),
      },
      body: JSON.stringify({
        model: getModel(),
        system,
        messages,
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      const err = new Error(`Token count failed: ${res.status} ${text}`.trim());
      err.statusCode = 502;
      throw err;
    }

    const json = await res.json();
    return json?.input_tokens ?? null;
  } catch (error) {
    throw error;
  }
}

