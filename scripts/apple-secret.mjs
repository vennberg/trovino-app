// Gera o "Secret Key (for OAuth)" que o Supabase pede no provedor Apple (só para o login da Apple no SITE).
// No iPhone o login é nativo e não usa este segredo. A Apple aceita no máximo 6 meses: rode de novo antes de vencer.
// Uso: node scripts/apple-secret.mjs <caminho/AuthKey_XXXX.p8> <KEY_ID> <TEAM_ID> <SERVICES_ID>
// Ex.: node scripts/apple-secret.mjs ~/Downloads/AuthKey_ABC123.p8 ABC123 2486JN33XM io.trovino.web
import { readFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';

const [file, kid, team, sub] = process.argv.slice(2);
if (!file || !kid || !team || !sub) {
  console.error('Uso: node scripts/apple-secret.mjs <AuthKey.p8> <KEY_ID> <TEAM_ID> <SERVICES_ID>');
  process.exit(1);
}
const b64url = b => Buffer.from(b).toString('base64url');
const der = Buffer.from(readFileSync(file, 'utf8').replace(/-----[^-]+-----/g, '').replace(/\s+/g, ''), 'base64');
const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
const now = Math.floor(Date.now() / 1000);
const exp = now + 180 * 24 * 3600 - 60; // ~6 meses
const head = b64url(JSON.stringify({ alg: 'ES256', kid }));
const body = b64url(JSON.stringify({ iss: team, iat: now, exp, aud: 'https://appleid.apple.com', sub }));
const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(`${head}.${body}`));
console.log(`${head}.${body}.${b64url(sig)}`);
console.error(`\nVálido até ${new Date(exp * 1000).toLocaleDateString('pt-BR')}. Cole no Supabase > Authentication > Providers > Apple > Secret Key.`);
