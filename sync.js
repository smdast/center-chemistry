import { questions } from "./questions.js";
import { readRecords, unpack, uid, combine } from "./records.js";
let revision = 0;
const listeners = new Set();
export function subscribe(fn) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export function notify() {
  revision++;
  for (const f of listeners) f();
}
export const snapshot = () => revision;
export let warning = "",
  db = {};
export const cats = [
    "物質の構造・状態",
    "反応・平衡",
    "無機化学",
    "有機化学",
    "高分子化合物",
  ],
  tabs = ["分野別演習", "復習ノート", "学習記録"],
  modes = ["すべて", "未回答", "要復習", "保存済み", "過去の誤答", "正解済み"],
  key = "chem.study.v1";
questions.sort(
  (a, b) =>
    b.id.slice(0, 2) - a.id.slice(0, 2) ||
    Number(a.id.endsWith("-r")) - Number(b.id.endsWith("-r")) ||
    a.id.split("-")[1] - b.id.split("-")[1] ||
    a.id.split("-")[2] - b.id.split("-")[2],
);
const warn = () => {
  warning =
    "記録を保存できません。ブラウザの設定を確認して記録を書き出してください。";
  notify();
};
let storageKey = key;
try {
  storageKey = localStorage.getItem(key + ".active") || key;
  db = readRecords(storageKey);
} catch {
  warn();
}
function save() {
  try {
    db = combine(db, readRecords(storageKey));
    localStorage.setItem(storageKey, JSON.stringify(db));
    driveSync.changed();
  } catch {
    warn();
  }
}
const rec = (x) => (db[x.id] ??= { log: [], star: false }),
  log = (x) => rec(x).log,
  last = (x) => log(x).at(-1),
  wrong = (x) => last(x)?.ok === false,
  star = (x) => rec(x).star,
  correct = (x) => last(x)?.ok === true;
const info = (x) => {
  let [y, g, n] = x.id.split("-");
  return (
    "20" +
    y +
    (x.id.endsWith("-r") ? "年 追試　第" : "年 本試　第") +
    g +
    "問　解答 " +
    n +
    (x.a.length > 1 ? "–" + (+n + x.a.length - 1) : "")
  );
};
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const fmt = (t) =>
  new Date(t).toLocaleDateString("ja-JP", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export { storageKey, log, last, wrong, correct, star, info, pct, fmt };
export function mark(x) {
  const r = rec(x);
  r.star = !r.star;
  r.starAt = Math.max(Date.now(), (r.starAt || 0) + 1);
  save();
  notify();
}
export function grade(x, answer) {
  const canonical = (v) => (x.u ? [...v].sort().join("") : v);
  const ok = canonical(x.a) === canonical(answer);
  log(x).push({ id: uid(), time: Date.now(), ok, answer });
  save();
  notify();
  return ok;
}
export function restore(text) {
  const records = unpack(JSON.parse(text));
  if (!confirm("現在の記録に追加しますか？ 同じ解答履歴は重複しません。"))
    return false;
  db = combine(db, records);
  save();
  notify();
  return true;
}
export function backup() {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ v: 1, db })], { type: "application/json" }),
  );
  a.download = "chem-" + Date.now() + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
// Short-lived Google access tokens stay in this tab's session, outside study records.
export const driveSync = (() => {
  const clientId =
    "236295150837-70f1hpujq5ohcas6b4ua57d5flhv32hd.apps.googleusercontent.com";
  const scope = "https://www.googleapis.com/auth/drive.appdata";
  const base = "https://www.googleapis.com/drive/v3/";
  const upload = "https://www.googleapis.com/upload/drive/v3/files";
  const active = key + ".active";
  let auth = null,
    connecting = false,
    running = false,
    again = false,
    timer,
    loadPromise,
    lastSync = "",
    status = "",
    epoch = 0;
  const cache = new Map();
  const sessionKey = key + ".googleSession";
  function forget() {
    auth = null;
    try {
      sessionStorage.removeItem(sessionKey);
    } catch {}
  }
  function remember(a, k) {
    try {
      sessionStorage.setItem(
        sessionKey,
        JSON.stringify({ k, token: a.token, until: a.until }),
      );
    } catch {}
  }
  function resume() {
    if (storageKey !== key && location.origin === "https://smdast.github.io") {
      try {
        const saved = JSON.parse(sessionStorage.getItem(sessionKey));
        if (
          saved?.k === storageKey &&
          saved.token &&
          Number.isFinite(saved.until) &&
          saved.until > Date.now()
        ) {
          auth = {
            token: saved.token,
            until: saved.until,
            epoch,
            verify: true,
          };
          sync();
          return;
        }
      } catch {}
    }
    forget();
    announce(storageKey === key ? "Google同期" : "同期を再開");
    if (storageKey !== key && navigator.onLine) loadGoogle().catch(() => {});
  }
  function expire() {
    forget();
    announce("同期を再開");
    if (navigator.onLine) loadGoogle().catch(() => {});
  }
  function loadGoogle() {
    if (typeof google !== "undefined" && google.accounts?.oauth2)
      return Promise.resolve();
    return (loadPromise ??= new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.onload = resolve;
      s.onerror = reject;
      document.head.append(s);
    }).catch((e) => {
      loadPromise = null;
      throw e;
    }));
  }
  function announce(s) {
    status = s;
    notify();
  }
  function reset() {
    forget();
    epoch++;
    connecting = false;
    lastSync = "";
    cache.clear();
    clearTimeout(timer);
  }
  function profile() {
    try {
      return localStorage.getItem(active) || "";
    } catch {
      return "";
    }
  }
  function switchTo(k) {
    const value = readRecords(k);
    storageKey = k;
    db = value;
    notify();
  }
  function logout() {
    reset();
    localStorage.removeItem(active);
    switchTo(key);
    announce("Google同期");
  }
  async function api(a, url, opts = {}) {
    if (a.epoch !== epoch) throw Error("cancel");
    const response = await fetch(url, {
      ...opts,
      headers: { Authorization: "Bearer " + a.token, ...opts.headers },
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw Error(String(response.status));
    return response.json();
  }
  function connect() {
    if (connecting || auth) return;
    const previous = profile();
    const email = previous && localStorage.getItem(previous + ".label");
    const hint = email && email.includes("@") ? { login_hint: email } : {};
    connecting = true;
    const generation = ++epoch;
    announce("接続中…");
    const failed = () => {
      if (generation === epoch) {
        connecting = false;
        announce("接続できませんでした");
      }
    };
    try {
      google.accounts.oauth2
        .initTokenClient({
          client_id: clientId,
          scope,
          ...hint,
          include_granted_scopes: false,
          error_callback: failed,
          callback: async (res) => {
            if (generation !== epoch) return;
            if (!res.access_token || res.error) return failed();
            const a = {
              epoch: generation,
              token: res.access_token,
              until: Date.now() + Number(res.expires_in) * 1000 - 30000,
            };
            try {
              const { user } = await api(
                a,
                base +
                  "about?fields=user(permissionId,emailAddress,displayName)",
              );
              if (generation !== epoch) return;
              if (!user?.permissionId) throw Error("user");
              const k = key + ".drive." + user.permissionId,
                label =
                  user.emailAddress ||
                  user.displayName ||
                  "選択したGoogleアカウント";
              if (previous && previous !== k) {
                connecting = false;
                announce("アカウントを確認");
                return;
              }
              const guest = readRecords(key);
              let value = readRecords(k);
              if (
                Object.keys(guest).length &&
                !localStorage.getItem(k + ".imported")
              ) {
                if (
                  confirm(
                    label +
                      " にこの端末の未ログイン時の学習記録もコピーしますか？ キャンセルすると、アカウントの記録だけで続けます。",
                  )
                ) {
                  value = combine(value, guest);
                }
                localStorage.setItem(k, JSON.stringify(value));
                localStorage.setItem(k + ".imported", "1");
              }
              localStorage.setItem(k + ".label", label);
              localStorage.setItem(active, k);
              if (previous !== k) switchTo(k);
              auth = a;
              remember(a, k);
              connecting = false;
              sync();
            } catch {
              failed();
            }
          },
        })
        .requestAccessToken({ prompt: previous ? "" : "select_account" });
    } catch {
      failed();
    }
  }
  const updateUI = notify;
  async function files(a) {
    let pageToken = "",
      all = [];
    do {
      const params = new URLSearchParams({
        spaces: "appDataFolder",
        q: "trashed = false and name contains 'chem-v1-'",
        fields: "nextPageToken,files(id,name,version)",
        pageSize: "100",
      });
      if (pageToken) params.set("pageToken", pageToken);
      const data = await api(a, base + "files?" + params);
      all.push(...data.files);
      pageToken = data.nextPageToken;
    } while (pageToken);
    return all;
  }
  async function write(a, own, name, json) {
    if (own)
      return api(
        a,
        upload + "/" + encodeURIComponent(own.id) + "?uploadType=media",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: json,
        },
      );
    const boundary = "chem_" + uid();
    const body = [
      "--" + boundary,
      "Content-Type: application/json; charset=UTF-8",
      "",
      JSON.stringify({ name, parents: ["appDataFolder"] }),
      "--" + boundary,
      "Content-Type: application/json",
      "",
      json,
      "--" + boundary + "--",
      "",
    ].join("\r\n");
    return api(a, upload + "?uploadType=multipart", {
      method: "POST",
      headers: { "Content-Type": "multipart/related; boundary=" + boundary },
      body,
    });
  }
  // Each browser owns one file. Devices never replace one another's snapshots.
  async function cycle(a, k) {
    const valid = () => a === auth && storageKey === k && profile() === k;
    if (!valid()) return;
    if (a.verify) {
      const { user } = await api(a, base + "about?fields=user(permissionId)");
      if (!valid()) return;
      if (!user?.permissionId || key + ".drive." + user.permissionId !== k)
        throw Error("401");
      a.verify = false;
    }
    const device = localStorage.getItem(k + ".device") || uid();
    localStorage.setItem(k + ".device", device);
    const name = "chem-v1-" + device + ".json",
      list = await files(a);
    const snapshots = [];
    for (const file of list) {
      if (!valid()) return;
      let cached = cache.get(file.id);
      if (!cached || !file.version || cached.version !== file.version) {
        const value = unpack(
          await api(
            a,
            base + "files/" + encodeURIComponent(file.id) + "?alt=media",
          ),
        );
        if (!valid()) return;
        cached = { version: file.version, value };
        cache.set(file.id, cached);
      }
      snapshots.push(cached.value);
    }
    if (!valid()) return;
    const before = JSON.stringify(combine(db)),
      remote = combine(...snapshots);
    const merged = combine(db, readRecords(k), remote);
    const json = JSON.stringify(merged);
    localStorage.setItem(k, json);
    db = merged;
    if (before !== json) updateUI();
    const own = list.find((f) => f.name === name);
    if (!own || json !== JSON.stringify(remote)) {
      const saved = await write(
        a,
        own,
        name,
        JSON.stringify({ v: 1, db: merged }),
      );
      if (!valid()) return;
      const verified = unpack(
        await api(
          a,
          base + "files/" + encodeURIComponent(saved.id) + "?alt=media",
        ),
      );
      if (JSON.stringify(verified) !== json) throw Error("readback");
    }
    if (!valid()) return;
    lastSync = new Date().toLocaleTimeString("ja-JP");
    if (json !== JSON.stringify(combine(db))) {
      again = true;
      return;
    }
    announce("同期済み");
  }
  async function sync() {
    if (!auth) return;
    if (running) {
      again = true;
      return;
    }
    if (Date.now() >= auth.until) {
      expire();
      return;
    }
    if (!navigator.onLine) {
      announce("オフライン");
      return;
    }
    const a = auth,
      k = storageKey;
    running = true;
    announce("同期中…");
    try {
      if (navigator.locks) await navigator.locks.request(k, () => cycle(a, k));
      else await cycle(a, k);
    } catch (e) {
      if (auth === a) {
        if (e.message === "401") expire();
        else announce(e.message === "403" ? "権限を確認" : "同期待ち・再試行");
      }
    } finally {
      running = false;
      if (again) {
        again = false;
        sync();
      }
    }
  }
  function changed() {
    if (!auth) return;
    announce("同期待ち");
    clearTimeout(timer);
    timer = setTimeout(sync, 450);
  }
  addEventListener("online", sync);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) sync();
  });
  addEventListener("storage", (e) => {
    if (e.key === active || e.key === null) {
      reset();
      const k = profile();
      switchTo(k || key);
      resume();
    } else if (e.key === storageKey) {
      db = combine(db, readRecords(storageKey));
      updateUI();
    }
  });
  setInterval(() => {
    if (!document.hidden) sync();
  }, 60000);
  resume();
  return {
    changed,
    connect,
    sync,
    logout,
    loadGoogle,
    get ready() {
      return !!auth;
    },
    get busy() {
      return connecting;
    },
    get status() {
      return status;
    },
    get lastSync() {
      return lastSync;
    },
    get canResume() {
      return (
        !auth &&
        status === "同期を再開" &&
        navigator.onLine &&
        typeof google !== "undefined" &&
        !!google.accounts?.oauth2
      );
    },
    get account() {
      return storageKey === key
        ? ""
        : localStorage.getItem(storageKey + ".label") || "Googleアカウント";
    },
  };
})();
