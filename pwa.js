import { range } from "./art.js";
import { questions } from "./questions.js";
import { notify } from "./sync.js";
export let saved = 0,
  available = false;
export let installEvent,
  downloading = false,
  offlineStatus = "";
addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installEvent = event;
  notify();
});
addEventListener("appinstalled", () => {
  installEvent = null;
  notify();
});
export async function installApp() {
  if (!installEvent) return;
  const prompt = installEvent;
  installEvent = null;
  await prompt.prompt();
  notify();
}
const imagePaths = [
  ...questions.map((x) => "img/" + x.id + ".webp"),
  ...range(9).map((i) => "img/t" + (12 + i) + "-r.webp"),
  ...range(10).map((i) => "img/t" + (11 + i) + ".webp"),
];
export const imageCount = imagePaths.length;
function progressMessage(s) {
  offlineStatus = s;
  notify();
}
async function remainingImages() {
  const cache = await caches.open("chem-images-01");
  const saved = new Set((await cache.keys()).map((r) => r.url));
  return imagePaths.filter(
    (p) => !saved.has(new URL(p, document.baseURI).href),
  );
}
export async function checkOffline() {
  if (downloading) return;
  available = false;
  try {
    if (!navigator.serviceWorker?.controller) {
      progressMessage(
        "オフライン機能の準備中です。通信環境を確認し、再読み込みしてください。",
      );
      return;
    }
    const left = (await remainingImages()).length;
    progressMessage(
      left
        ? "画像 " +
            (imagePaths.length - left) +
            " / " +
            imagePaths.length +
            " 枚を保存済み"
        : "全" + questions.length + "問と原子量表を保存済みです。オフラインで演習できます。",
    );
    saved = imagePaths.length - left;
    available = !!left;
    notify();
  } catch {
    progressMessage("このブラウザでは画像を保存できません。");
  }
}
export async function downloadAll() {
  if (downloading) return;
  downloading = true;
  notify();
  try {
    const cache = await caches.open("chem-images-01"),
      pending = await remainingImages();
    let done = imagePaths.length - pending.length;
    async function worker() {
      while (pending.length) {
        const path = pending.pop();
        try {
          const res = await fetch(path);
          if (!res.ok) throw Error();
          if (!(await cache.match(path))) await cache.put(path, res);
          saved = ++done;
          progressMessage(
            "保存中　" + done + " / " + imagePaths.length + " 枚",
          );
        } catch {
          pending.length = 0;
        }
      }
    }
    await Promise.all(range(5).map(worker));
    if ((await remainingImages()).length) throw Error();
    downloading = false;
    await checkOffline();
  } catch {
    progressMessage(
      "保存を中断しました。通信と空き容量を確認して再開してください。",
    );
    available = true;
  } finally {
    downloading = false;
    notify();
  }
}
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.addEventListener("controllerchange", checkOffline);
  navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .catch(() => progressMessage("オフライン機能を開始できませんでした。"));
}
