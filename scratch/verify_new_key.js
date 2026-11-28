import fs from 'fs';
import path from 'path';

// Safely read GROQ_API_KEY from backend/.env without logging
const envPath = path.resolve('backend/.env');
let apiKey = '';
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split('\n');
  for (const line of lines) {
    if (line.trim().startsWith('GROQ_API_KEY=')) {
      apiKey = line.trim().substring('GROQ_API_KEY='.length).trim();
      break;
    }
  }
}

if (!apiKey) {
  console.error('ERROR: No GROQ_API_KEY found in backend/.env');
  process.exit(1);
}

const masked = apiKey.slice(0, 7) + '...' + apiKey.slice(-4);
console.log('Testing Key:', masked, `(Length: ${apiKey.length})`);

async function testModel(modelName) {
  console.log(`\n=======================================================`);
  console.log(`Checking Rate Limits for: ${modelName}`);
  console.log(`=======================================================`);

  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: modelName,
        messages: [{ role: 'user', content: 'healthcheck' }],
        max_tokens: 5
      })
    });

    console.log(`HTTP Status: ${res.status} ${res.statusText}`);

    const limitTokens = res.headers.get('x-ratelimit-limit-tokens');
    const remainingTokens = res.headers.get('x-ratelimit-remaining-tokens');
    const resetTokens = res.headers.get('x-ratelimit-reset-tokens');
    const limitRequests = res.headers.get('x-ratelimit-limit-requests');
    const remainingRequests = res.headers.get('x-ratelimit-remaining-requests');
    const resetRequests = res.headers.get('x-ratelimit-reset-requests');

    let bodyData = null;
    try {
      bodyData = await res.json();
    } catch {}

    const serviceTier = bodyData?.service_tier || res.headers.get('x-groq-service-tier') || 'unknown';

    console.log('\n--- VERIFIED HEADERS ---');
    console.log(`  x-ratelimit-limit-tokens:     ${limitTokens}`);
    console.log(`  x-ratelimit-remaining-tokens: ${remainingTokens}`);
    console.log(`  x-ratelimit-reset-tokens:     ${resetTokens}`);
    console.log(`  x-ratelimit-limit-requests:   ${limitRequests}`);
    console.log(`  x-ratelimit-remaining-requests: ${remainingRequests}`);
    console.log(`  service_tier:                 ${serviceTier}`);

    const is250K = Number(limitTokens) >= 250000;
    console.log(`\nVerified 250K TPM Upgrade: ${is250K ? 'YES (250K ACTIVE)' : 'NO (Still ' + limitTokens + ')'}`);

    return { modelName, status: res.status, limitTokens, remainingTokens, serviceTier, is250K };
  } catch (err) {
    console.error(`Error testing ${modelName}:`, err.message);
    return null;
  }
}

async function run() {
  const res120 = await testModel('openai/gpt-oss-120b');
  const res20 = await testModel('openai/gpt-oss-20b');

  console.log('\n=======================================================');
  console.log('                  VERIFICATION SUMMARY                 ');
  console.log('=======================================================');
  console.log(`GPT-OSS-120B Limit: ${res120?.limitTokens || 'Failed'} | Service Tier: ${res120?.serviceTier}`);
  console.log(`GPT-OSS-20B Limit:  ${res20?.limitTokens || 'Failed'} | Service Tier: ${res20?.serviceTier}`);
}

run();
