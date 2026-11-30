/*
 * Claves de las activaciones de los códigos, sacadas de ACCESS_CODE_SECRET (siempre las mismas para la misma clave):
 *   node tools/activation/keys.cjs private  → JWK privada (para el servidor; no se enseña nunca)
 *   node tools/activation/keys.cjs public   → JWK pública (para la app; no es secreta)
 * La clave se lee de la variable de entorno ACCESS_CODE_SECRET.
 */
const crypto = require('node:crypto');

const secret = process.env.ACCESS_CODE_SECRET;
if (!secret) { console.error('Falta ACCESS_CODE_SECRET'); process.exit(1); }
// orden de la curva P-256
const N = BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551');
let d = 0n;
for (let i = 0; d === 0n; i++) {
  const h = crypto.createHmac('sha256', secret).update(`kasafit-activation-key-v1:${i}`).digest('hex');
  d = BigInt('0x' + h) % N;
}
const dBuf = Buffer.from(d.toString(16).padStart(64, '0'), 'hex');
const ecdh = crypto.createECDH('prime256v1');
ecdh.setPrivateKey(dBuf);
const pub = ecdh.getPublicKey(); // 0x04 | x | y
const b64 = (b) => b.toString('base64url');
const jwk = { kty: 'EC', crv: 'P-256', x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33, 65)) };
const which = process.argv[2];
if (which === 'private') process.stdout.write(JSON.stringify({ ...jwk, d: b64(dBuf) }));
else if (which === 'public') process.stdout.write(JSON.stringify(jwk));
else { console.error('Uso: keys.cjs private|public'); process.exit(1); }
