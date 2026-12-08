import { privateKeyToPublicKey, publicKeyToPrivateKey } from "./elliptic-curve.js";

const root = document.getElementById("curve-demo");
const privateInput = root.querySelector("#curve-private");
const publicInput = root.querySelector("#curve-public");
const status = root.querySelector("#curve-status");
const buttons = root.querySelectorAll("button");
async function run(action) {
  buttons.forEach(button => { button.disabled = true; });
  status.textContent = "正在计算…";
  await new Promise(resolve => setTimeout(resolve, 20));
  try {
    if (action === "public") {
      const input = privateInput.value.trim();
      if (!/^(?:[0-9]+|0x[0-9a-f]+)$/i.test(input)) throw new Error("私钥请输入十进制整数，或以 0x 开头的十六进制整数");
      publicInput.value = privateKeyToPublicKey(BigInt(input));
      status.textContent = "公钥计算完成。";
    } else {
      const k = publicKeyToPrivateKey(publicInput.value.trim());
      privateInput.value = "0x" + k.toString(16).padStart(64, "0");
      status.textContent = "私钥恢复完成，已重新计算公钥并核验。";
    }
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : String(error);
  } finally {
    buttons.forEach(button => { button.disabled = false; });
  }
}
root.querySelector("#curve-to-public").addEventListener("click", () => run("public"));
root.querySelector("#curve-to-private").addEventListener("click", () => run("private"));
