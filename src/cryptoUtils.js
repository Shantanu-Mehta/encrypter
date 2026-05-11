import CryptoJS from "crypto-js";

function toHex(bytes) {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function generateRandomHex(length = 32) {
  const arr = new Uint8Array(length);
  if (typeof window !== "undefined" && window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return toHex(arr);
}

export function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

export function encryptTextWithKey(masterKeyHex, plaintext) {
  const ivHex = generateRandomHex(16);
  const iv = CryptoJS.enc.Hex.parse(ivHex);
  const key = CryptoJS.enc.Hex.parse(masterKeyHex);
  const encrypted = CryptoJS.AES.encrypt(CryptoJS.enc.Utf8.parse(plaintext), key, { iv });
  const ciphertextBase64 = encrypted.ciphertext.toString(CryptoJS.enc.Base64);
  return `${ivHex}:${ciphertextBase64}`;
}

export function decryptTextWithKey(masterKeyHex, packed) {
  const [ivHex, ciphertextBase64] = packed.split(":");
  const iv = CryptoJS.enc.Hex.parse(ivHex);
  const key = CryptoJS.enc.Hex.parse(masterKeyHex);
  const cipherParams = CryptoJS.lib.CipherParams.create({ ciphertext: CryptoJS.enc.Base64.parse(ciphertextBase64) });
  const decrypted = CryptoJS.AES.decrypt(cipherParams, key, { iv });
  return decrypted.toString(CryptoJS.enc.Utf8);
}

export async function encryptFileBlob(file, masterKeyHex) {
  const text = await readFileAsText(file);
  const packed = encryptTextWithKey(masterKeyHex, text);
  const blob = new Blob([packed], { type: "text/plain" });
  const name = `${file.name}.enc.txt`;
  return { blob, name };
}

export function decryptFileText(packedText, masterKeyHex) {
  return decryptTextWithKey(masterKeyHex, packedText);
}
