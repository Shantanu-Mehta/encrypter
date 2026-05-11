import React, { useState, useEffect } from "react";
import CryptoJS from "crypto-js";
import "./App.css";
import { generateRandomHex, encryptFileBlob, decryptFileText, encryptTextWithKey, readFileAsText } from "./cryptoUtils";

function App() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [key, setKey] = useState("");
  const [algorithm, setAlgorithm] = useState("AES");
  const [showKey, setShowKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedEncryptedFile, setSelectedEncryptedFile] = useState(null);

  useEffect(() => {
    const saved = localStorage.getItem("encrypter_key");
    if (saved) setKey(saved);
  }, []);

  function saveKey(k) {
    localStorage.setItem("encrypter_key", k);
    setKey(k);
  }

  function handleGenerateAndSave() {
    const k = generateRandomHex(32);
    saveKey(k);
  }

  function handleCopyKey() {
    if (!key) return;
    if (navigator && navigator.clipboard) navigator.clipboard.writeText(key).then(() => {
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    });
  }

  async function handleFileChange(e) {
    try {
      const f = e.target.files && e.target.files[0];
      setSelectedFile(f || null);
    } catch (err) {
      setOutput("Failed to read selected file");
    }
  }

  async function handleEncryptedFileChange(e) {
    try {
      const f = e.target.files && e.target.files[0];
      setSelectedEncryptedFile(f || null);
    } catch (err) {
      setOutput("Failed to read selected encrypted file");
    }
  }

  async function handleEncryptFile() {
    if (!selectedFile) {
      setOutput("No file selected to encrypt");
      return;
    }
    try {
      let master = key;
      if (!master) {
        master = generateRandomHex(32);
        saveKey(master);
      }
      const { blob, name } = await encryptFileBlob(selectedFile, master);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setOutput(`Encrypted and downloaded ${name}`);
    } catch (err) {
      setOutput("File encryption failed");
    }
  }

  async function handleImportEncrypted(e) {
    try {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const text = await readFileAsText(f);
      const master = key;
      if (!master) {
        setOutput("No master key stored to decrypt file");
        return;
      }
      try {
        const plain = decryptFileText(text, master);
        setOutput(plain);
        const blob = new Blob([plain], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = f.name.replace(/\.enc\.txt$/i, ".dec.txt");
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      } catch (err) {
        setOutput("Decryption failed: wrong key or corrupted file");
      }
    } catch (err) {
      setOutput("Failed to import encrypted file");
    }
  }

  async function handleDecryptSelectedFile() {
    if (!selectedEncryptedFile) {
      setOutput("No encrypted file selected");
      return;
    }
    try {
      const text = await readFileAsText(selectedEncryptedFile);
      const master = key;
      if (!master) {
        setOutput("No master key stored to decrypt file");
        return;
      }
      try {
        const plain = decryptFileText(text, master);
        setOutput(plain);
        const blob = new Blob([plain], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = selectedEncryptedFile.name.replace(/\.enc\.txt$/i, ".dec.txt");
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      } catch (err) {
        setOutput("Decryption failed: wrong key or corrupted file");
      }
    } catch (err) {
      setOutput("Failed to read encrypted file");
    }
  }

  function handleEncryptOrHash() {
    if (!input) return setOutput("");
    if (algorithm === "SHA256") return setOutput(CryptoJS.SHA256(input).toString());
    if (algorithm === "SHA1") return setOutput(CryptoJS.SHA1(input).toString());
    if (algorithm === "MD5") return setOutput(CryptoJS.MD5(input).toString());
    if (algorithm === "Base64") {
      const words = CryptoJS.enc.Utf8.parse(input);
      return setOutput(CryptoJS.enc.Base64.stringify(words));
    }
    if (!key) {
      const generated = generateRandomHex(32);
      saveKey(generated);
    }
    try {
      if (algorithm === "AES") return setOutput(encryptTextWithKey(key, input));
      if (algorithm === "TripleDES") return setOutput(CryptoJS.TripleDES.encrypt(input, key).toString());
      if (algorithm === "DES") return setOutput(CryptoJS.DES.encrypt(input, key).toString());
      setOutput("Unsupported algorithm");
    } catch (e) {
      setOutput("Encryption failed");
    }
  }

  function handleDecrypt() {
    if (!output) return setOutput("");
    if (algorithm === "SHA256" || algorithm === "SHA1" || algorithm === "MD5") return setOutput("Cannot decrypt a hash");
    try {
      if (algorithm === "Base64") {
        const parsed = CryptoJS.enc.Base64.parse(output);
        return setOutput(parsed.toString(CryptoJS.enc.Utf8));
      }
      if (!key) return setOutput("No key available to decrypt");
      if (algorithm === "AES") {
        try {
          const plain = decryptFileText(output, key);
          return setOutput(plain || "Invalid key or data");
        } catch (err) {
          return setOutput("Invalid key or data");
        }
      }
      if (algorithm === "TripleDES") {
        const bytes = CryptoJS.TripleDES.decrypt(output, key);
        return setOutput(bytes.toString(CryptoJS.enc.Utf8) || "Invalid key or data");
      }
      if (algorithm === "DES") {
        const bytes = CryptoJS.DES.decrypt(output, key);
        return setOutput(bytes.toString(CryptoJS.enc.Utf8) || "Invalid key or data");
      }
      setOutput("Unsupported algorithm");
    } catch (e) {
      setOutput("Decryption failed");
    }
  }

  function handleCopy() {
    if (!output) return;
    if (navigator && navigator.clipboard) navigator.clipboard.writeText(output);
  }

  function handleClear() {
    setInput("");
    setOutput("");
  }

  return (
    <div className="app-root light">
      <header className="app-header">
        <div className="logo">E</div>
        <div className="title">CipherLock</div>
      </header>
      <main className="layout">
        <aside className="left-panel">
          <div className="panel controls-panel">
            <label className="label">Algorithm</label>
            <select className="select" value={algorithm} onChange={(e) => setAlgorithm(e.target.value)}>
              <optgroup label="Encryption">
                <option value="AES">AES</option>
                <option value="TripleDES">TripleDES</option>
                <option value="DES">DES</option>
                <option value="Base64">Base64 (encode)</option>
              </optgroup>
              <optgroup label="Hashing">
                <option value="SHA256">SHA-256</option>
                <option value="SHA1">SHA-1</option>
                <option value="MD5">MD5</option>
              </optgroup>
            </select>

            <label className="label">Key</label>
            <div className="key-row">
              <input className="key-input" type="text" value={showKey ? key : key.replace(/./g, "•")} onChange={(e) => setKey(e.target.value)} readOnly={!showKey} />
            </div>
            <div className="key-actions">
              <button className="btn" onClick={() => setShowKey((s) => !s)}>{showKey ? "Hide" : "Show"}</button>
              <button className="btn" onClick={handleGenerateAndSave}>Generate</button>
              <button className="btn" onClick={() => saveKey(key)}>Save</button>
              <button className="btn" onClick={handleCopyKey}>{copiedKey ? "Copied" : "Copy Key"}</button>
            </div>
            

            <div className="file-tools">
              <label className="label">Plaintext file</label>
              <input className="file-input" type="file" accept=".txt" onChange={handleFileChange} />
              <div style={{height:8}} />
              <button className="btn" onClick={handleEncryptFile}>Encrypt Selected File</button>
              <label className="label" style={{marginTop:12}}>Import encrypted file</label>
              <input className="file-input" type="file" accept=".enc.txt,text/plain" onChange={handleEncryptedFileChange} />
              <div style={{height:8}} />
              <button className="btn" onClick={handleDecryptSelectedFile}>Decrypt Selected File</button>
            </div>

            <div className="actions-vertical">
              <button className="primary large" onClick={handleEncryptOrHash}>Encrypt / Hash</button>
              <button className="primary large" onClick={handleDecrypt}>Decrypt</button>
              <button className="secondary" onClick={handleCopy}>Copy Output</button>
              <button className="secondary" onClick={handleClear}>Clear</button>
            </div>
          </div>
        </aside>

        <section className="right-panel">
          <div className="panel io-panel">
            <label className="label">Input</label>
            <textarea className="input-area" value={input} onChange={(e) => setInput(e.target.value)} />
          </div>
          <div className="panel io-panel">
            <label className="label">Output</label>
            <textarea className="output-area" value={output} readOnly />
          </div>
        </section>
      </main>
      <footer className="app-footer">Key is stored locally for decryption</footer>
    </div>
  );
}

export default App;