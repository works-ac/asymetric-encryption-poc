import { spawnSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import fs from "node:fs";
import { createInterface } from "node:readline/promises";

async function getInput(question) {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const answer = await rl.question(question);
  rl.close();

  return answer;
}

/** Converts multiline text into a single-line string with escaped newlines. */
function toCopyable(text = "") {
  return text.replace(/\r?\n/g, "\\n");
}

/** Copies text to the system clipboard using the platform's native utility. */
function copyToClipboard(text) {
  const commands = {
    win32: ["clip", []],
    darwin: ["pbcopy", []],
    linux: ["xclip", ["-selection", "clipboard"]],
  };
  const [cmd, args] = commands[process.platform] ?? commands.linux;
  const result = spawnSync(cmd, args, { input: text, encoding: "utf-8" });

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(
      `Clipboard command "${cmd}" failed with exit code ${result.status}`,
    );
  }
}

async function init() {
  const keyLength = await getInput(
    "Enter the key length in bits (default: 2048): ",
  );

  const { privateKey, publicKey } = generateKeyPairSync("rsa", {
    modulusLength: Number(keyLength || "2048"),
    publicKeyEncoding: {
      type: "spki",
      format: "pem",
    },
    privateKeyEncoding: {
      type: "pkcs8",
      format: "pem",
    },
  });

  if (!fs.existsSync("keys")) fs.mkdirSync("keys");

  fs.writeFileSync("./keys/private.pem", privateKey, "utf-8");
  fs.writeFileSync("./keys/public.pem", publicKey, "utf-8");

  console.log("Keys generated successfully");

  const copyPublicKey = await getInput(
    "Do you want to copy the public key (Y/N): ",
  );

  if (copyPublicKey && copyPublicKey.toLowerCase() === "y") {
    const copyableKey = toCopyable(publicKey);
    copyToClipboard(copyableKey);
  }

  const copyPrivateKey = await getInput(
    "Do you want to copy the private key (Y/N): ",
  );

  if (copyPrivateKey && copyPrivateKey.toLowerCase() === "y") {
    const copyableKey = toCopyable(privateKey);
    copyToClipboard(copyableKey);
  }
}

init().catch((error) => console.error("Error\n", error));
