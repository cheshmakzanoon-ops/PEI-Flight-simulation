/** Small CPU-only typing boundary; the actual implementation is Node's
 * built-in crypto, not a player dependency. */
declare module 'node:crypto' {
 interface Hash { update(input:Uint8Array):Hash; digest(encoding:'hex'):string }
 export function createHash(algorithm:'sha256'):Hash;
}
