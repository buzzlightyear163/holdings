import { ed25519 } from "@noble/curves/ed25519.js";

const ALPHA = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

export function b58decode(s: string): Uint8Array {
  const bytes: number[] = [0];
  for (const ch of s) {
    const v = ALPHA.indexOf(ch);
    if (v < 0) throw new Error("bad base58");
    let carry = v;
    for (let i = 0; i < bytes.length; i++) {
      carry += bytes[i] * 58;
      bytes[i] = carry & 0xff;
      carry >>= 8;
    }
    while (carry) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  for (const ch of s) {
    if (ch !== "1") break;
    bytes.push(0);
  }
  return Uint8Array.from(bytes.reverse());
}

/** True for a normal wallet key. False for program-owned addresses (PDAs) like bonding curves and pools. */
export function isOnCurve(address: string): boolean {
  try {
    const b = b58decode(address);
    if (b.length !== 32) return false;
    ed25519.Point.fromBytes(b);
    return true;
  } catch {
    return false;
  }
}
