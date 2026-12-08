// 仅用于本文的自定义曲线，不适用于比特币 secp256k1。
type Point = [bigint, bigint] | null; // null 表示无穷远点
const p = 45n * 2n ** 256n - 1n;
const order = 2n ** 256n;
const G: Point = [
   1154728961786044835066287756578474514185667284443415760357875587775483893430799n,
  1063959330280102154410896041972210528697599156055562134145465714464702193797819n,
];
const mod = (n: bigint): bigint => ((n % p) + p) % p;

function inverse(n: bigint): bigint {
  let a = mod(n), b = p, x = 1n, y = 0n;
  while (b !== 0n) {
    const q = a / b;
    [a, b] = [b, a % b];
    [x, y] = [y, x - q * y];
  }
  if (a !== 1n) throw new Error("分母不存在模逆元");
  return mod(x);
}

function add(a: Point, b: Point): Point {
  if (a === null) return b;
  if (b === null) return a;
  if (a[0] === b[0] && mod(a[1] + b[1]) === 0n) return null;
  const slope = a[0] === b[0]
    ? mod(3n * a[0] * a[0] * inverse(2n * a[1]))
    : mod((b[1] - a[1]) * inverse(b[0] - a[0]));
  const x = mod(slope * slope - a[0] - b[0]);
  return [x, mod(slope * (a[0] - x) - a[1])];
}

function multiply(k: bigint, point: Point): Point {
  let result: Point = null;
  while (k > 0n) {
    if (k & 1n) result = add(result, point);
    point = add(point, point);
    k >>= 1n;
  }
  return result;
}

function powMod(base: bigint, exponent: bigint): bigint {
  let result = 1n;
  while (exponent > 0n) {
    if (exponent & 1n) result = mod(result * base);
    base = mod(base * base);
    exponent >>= 1n;
  }
  return result;
}

function encode(point: Point): string {
  if (point === null) throw new Error("无穷远点不能编码为公钥");
  return (point[1] % 2n === 0n ? "02" : "03") + point[0].toString(16).padStart(66, "0");
}

function decode(text: string): Point {
  if (!/^(02|03)[0-9a-f]{66}$/i.test(text)) throw new Error("请输入 34 字节压缩公钥（68 个十六进制字符）");
  const x = BigInt("0x" + text.slice(2));
  if (x >= p) throw new Error("公钥的 x 坐标超出范围");
  const rhs = mod(x ** 3n + 7n);
  let y = powMod(rhs, (p + 1n) / 4n);
  if (y % 2n !== BigInt(parseInt(text.slice(0, 2), 16) % 2)) y = p - y;
  if (y >= p || mod(y * y) !== rhs) throw new Error("公钥不在曲线上");
  return [x, y];
}

/** 私钥转换为 34 字节压缩公钥（十六进制）。 */
export function privateKeyToPublicKey(privateKey: bigint): string {
  if (privateKey <= 0n || privateKey >= order) throw new Error("私钥必须在 1 到 2²⁵⁶ − 1 之间");
  return encode(multiply(privateKey, G));
}

/** 用逐位判断奇偶的方法，从压缩公钥恢复私钥。 */
export function publicKeyToPrivateKey(publicKey: string): bigint {
  const point = decode(publicKey);
  const powers: Point[] = [G];
  for (let i = 1; i < 256; i++) powers.push(add(powers[i - 1], powers[i - 1]));
  const half = powers[255];
  if (half === null || half[1] !== 0n || add(half, half) !== null) throw new Error("生成点的阶不是 2²⁵⁶");
  let remaining = point, k = 0n;
  for (let i = 0; i < 256; i++) {
    let probe = remaining;
    for (let j = i; j < 255 && probe !== null; j++) probe = add(probe, probe);
    if (probe !== null) {
      if (probe[0] !== half[0] || probe[1] !== half[1]) throw new Error("公钥不在生成点的子群中");
      k |= 1n << BigInt(i);
      const power = powers[i];
      if (power === null) throw new Error("生成点的阶不是 2²⁵⁶");
      remaining = add(remaining, [power[0], mod(-power[1])]);
    }
  }
  if (remaining !== null || k === 0n || privateKeyToPublicKey(k) !== encode(point)) throw new Error("公钥不在生成点的子群中");
  return k;
}
