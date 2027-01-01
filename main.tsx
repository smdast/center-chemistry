import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import { createRoot } from "react-dom/client";
import {
  Button,
  IconButton,
  Card,
  ClickableCard,
  Badge,
  ProgressBar,
  Heading,
  TabList,
  Tab,
  ToggleButton,
  Lightbox,
  Banner,
  Selector,
  BottomSheet,
  Dialog,
  SegmentedControl,
  SegmentedControlItem,
  FileInput,
  Item,
  SelectableCard,
  Toolbar,
} from "@astryxdesign/core";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "./study.css";
import { questions as all } from "./questions.js";
import { compounds, drawings } from "./structures.js";
import { colors, ink, art, diagram, range, icons } from "./art.js";
import {
  cats,
  tabs,
  modes,
  info,
  log,
  wrong,
  star,
  correct,
  last,
  fmt,
  pct,
  grade,
  mark,
  storageKey,
  subscribe,
  snapshot,
  restore,
  backup,
  warning,
  driveSync as drive,
} from "./sync.js";
import * as offline from "./pwa.js";
type Question = (typeof all)[number];
type Sheet = "sync" | "settings" | null;
type Filter = {
  exam: string;
  cat: number;
  topic: string;
  year: string;
  mode: number;
};
const blank = { exam: "all", cat: -1, topic: "", year: "", mode: 0 };
const checks = [
  () => true,
  (x: Question) => !last(x),
  wrong,
  star,
  (x: Question) => log(x).some((e) => !e.ok),
  correct,
];
const mobile = matchMedia("(max-width: 720px)");
const usePhone = () =>
  useSyncExternalStore(
    (cb) => {
      mobile.addEventListener("change", cb);
      return () => mobile.removeEventListener("change", cb);
    },
    () => mobile.matches,
  );
const scrollTop = () => window.scrollTo(0, 0);
function Icon({ name, fill = false }: { name: string; fill?: boolean }) {
  const paths = {
    ...icons,
    prev: "M20 12H4M11 5L4 12 11 19",
    close: "M5 5L19 19M5 19L19 5",
    shuffle:
      "M3 6H6Q9 6 12 12T18 18H21M17 14L21 18 17 22M3 18H6L9 15M15 8L18 6H21M17 2L21 6 17 10",
    cloud: "M7 19A5 5 0 0 1 6 9A7 7 0 0 1 19 10A4.6 4.6 0 0 1 18 19Z",
  };
  return (
    <svg
      aria-hidden
      width="20"
      height="20"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={fill ? "currentColor" : "none"}
    >
      <path d={paths[name]} />
    </svg>
  );
}
function Save({ x, compact = false }: { x: Question; compact?: boolean }) {
  return (
    <ToggleButton
      label={star(x) ? "保存済み" : "保存"}
      isIconOnly={compact}
      size="lg"
      icon={<Icon name="save" fill={star(x)} />}
      isPressed={star(x)}
      onPressedChange={() => mark(x)}
    />
  );
}
function Navigation({ tab, home, miss, phone }) {
  return (
    <nav>
      <TabList
        aria-label="メインメニュー"
        size={phone ? "md" : "lg"}
        layout="fill"
        hasDivider={false}
        value={String(tab)}
        onChange={(v) => home(+v)}
      >
        {tabs.map((s, i) => (
          <Tab
            key={s}
            value={String(i)}
            label={phone ? ["演習", "復習", "記録"][i] : s}
            icon={<Icon name={["book", "back", "chart"][i]} />}
            endContent={
              i === 1 && miss ? (
                <Badge label={miss} variant="warning" />
              ) : undefined
            }
            onClick={() => {
              if (i === tab) home(i);
            }}
          />
        ))}
      </TabList>
    </nav>
  );
}
function Progress({ value, max, label = "正解済み" }) {
  return (
    <ProgressBar
      label={label}
      value={value}
      max={max}
      isLabelHidden
      hasValueLabel={false}
    />
  );
}
function Summary({ miss, home }) {
  const done = all.filter(last).length;
  return (
    <Card padding={0} width="100%">
      <div className="summary">
        <div className="line">
          <span>全体の学習進捗</span>
          <strong>{pct(done, all.length)}%</strong>
        </div>
        <Progress value={done} max={all.length} label="回答率" />
        <div className="numbers">
          <div>
            回答済み
            <b>
              {done}
              <small> / {all.length}</small>
            </b>
          </div>
          <div>
            正解済み<b>{done - miss}</b>
          </div>
          <button onClick={() => home(1)}>
            要復習
            <b>
              {miss} <Icon name="arrow" />
            </b>
          </button>
        </div>
      </div>
    </Card>
  );
}
function inExam(exam: string) {
  return all.filter(
    (x) => exam === "all" || x.id.endsWith("-r") === (exam === "extra"),
  );
}
function Exam({ value, change }) {
  return (
    <SegmentedControl
      label="試験区分"
      layout="fill"
      value={value}
      onChange={change}
    >
      <SegmentedControlItem value="all" label="両方" />
      <SegmentedControlItem value="main" label="本試験" />
      <SegmentedControlItem value="extra" label="追試験" />
    </SegmentedControl>
  );
}
const formulaSrc = (name: string) =>
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    drawings[name]
      .replace("<svg ", "<svg width='1280' height='620' ")
      .replace(
        "<!-- END OF HEADER -->",
        "<rect width='320' height='155' fill='white'/>",
      ),
  );
function Subjects({ open, pool }) {
  return (
    <>
      <div className="line">
        <Heading level={3}>分野を選ぶ</Heading>
        <Button
          variant="ghost"
          label="全問題を見る"
          endContent={<Icon name="arrow" />}
          onClick={() => open(-1)}
        />
      </div>
      <div className="subjects">
        {cats.map((label, i) => {
          const a = pool.filter((x) => x.c === i),
            done = a.filter(correct).length;
          return (
            <ClickableCard
              key={label}
              label={label}
              width="100%"
              padding={0}
              onClick={() => open(i)}
            >
              <div className="subject">
                <div
                  className="artbox"
                  style={{ background: colors[i] }}
                  dangerouslySetInnerHTML={{ __html: art(i) }}
                />
                <div className="subjectText">
                  <div className="line">
                    <strong>{label}</strong>
                    <span style={{ color: ink[i] }}>
                      <Icon name="arrow" />
                    </span>
                  </div>
                  <small>
                    正解済み　{done} / {a.length} 問
                  </small>
                  <Progress value={done} max={a.length} label={label} />
                </div>
              </div>
            </ClickableCard>
          );
        })}
      </div>
    </>
  );
}
function FilterSelect({ label, values, value, change, search = false }) {
  const phone = usePhone();
  return (
    <Selector
      label={label}
      isLabelHidden
      size="lg"
      width="100%"
      value={String(value)}
      options={values.map(([v, l]) => ({ value: String(v), label: l }))}
      onChange={change}
      hasSearch={search}
      searchPlaceholder="単元を検索"
      emptySearchText="該当する単元がありません"
      presentation={phone ? "bottom-sheet" : "popover"}
    />
  );
}
function Catalog({ filter, setFilter, review, start, back }) {
  const { cat, topic, year, mode }: Filter = filter;
  const eligible = inExam(filter.exam).filter((x) => cat < 0 || x.c === cat);
  const topics = [...new Set(eligible.map((x) => x.t))].sort((a, b) =>
    a.localeCompare(b, "ja"),
  );
  const inRange = eligible.filter(
    (x) => (!topic || x.t === topic) && x.id.startsWith(year),
  );
  const list = inRange.filter(checks[mode]);
  const change = (patch) => setFilter({ ...filter, ...patch });
  const random = () => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    start(a, 0);
  };
  return (
    <section className="stack">
      {review ? (
        <SegmentedControl
          label="復習対象"
          layout="fill"
          value={String(mode)}
          onChange={(v) => change({ mode: +v })}
        >
          {[2, 3, 4].map((i) => (
            <SegmentedControlItem
              key={i}
              value={String(i)}
              label={
                ["要復習", "保存", "誤答歴"][i - 2] +
                " " +
                inRange.filter(checks[i]).length
              }
            />
          ))}
        </SegmentedControl>
      ) : null}
      <Exam
        value={filter.exam}
        change={(exam) =>
          change({
            exam,
            year: exam === "extra" && String(year) === "11" ? "" : year,
            topic: inExam(exam).some(
              (x) => (cat < 0 || x.c === cat) && x.t === topic,
            )
              ? topic
              : "",
          })
        }
      />
      <div className="filters">
        <FilterSelect
          label="分野"
          value={cat}
          change={(v) => change({ cat: +v, topic: "" })}
          values={[[-1, "全分野"], ...cats.map((c, i) => [i, c])]}
        />
        <FilterSelect
          label="単元"
          value={topic}
          change={(v) => change({ topic: v })}
          values={[["", "全単元"], ...topics.map((t) => [t, t])]}
          search
        />
        <FilterSelect
          label="年度"
          value={year}
          change={(v) => change({ year: v })}
          values={[
            ["", "全年度"],
            ...range(filter.exam === "extra" ? 9 : 10).map((i) => [
              20 - i,
              2020 - i + "年",
            ]),
          ]}
        />
        {review ? (
          <Button
            label="絞り込み解除"
            variant="secondary"
            onClick={() => setFilter({ ...blank, mode })}
          />
        ) : (
          <FilterSelect
            label="解答状況"
            value={mode}
            change={(v) => change({ mode: +v })}
            values={modes.map((s, i) => [i, i ? s : "全解答状況"])}
          />
        )}
      </div>
      {list.length ? (
        <>
          <div className="start">
            <Button
              label="ランダム"
              icon={<Icon name="shuffle" />}
              variant="secondary"
              size="lg"
              onClick={random}
            />
            <Button
              variant="primary"
              label={"演習を始める（" + list.length + "問）"}
              size="lg"
              onClick={() => start(list, 0)}
            />
          </div>
          <Card padding={0} width="100%">
            <div className="rows">
              {list.map((x, i) => (
                <div className="entry" key={x.id} id={"row-" + x.id}>
                  <Item
                    onClick={() => start(list, i)}
                    label={
                      <span className="name">
                        {x.t}{" "}
                        {last(x) && (
                          <Badge
                            variant={wrong(x) ? "error" : "success"}
                            label={wrong(x) ? "要復習" : "正解済み"}
                          />
                        )}
                      </span>
                    }
                    description={
                      <span className="sub">
                        {info(x)} · {cats[x.c]}
                      </span>
                    }
                  />
                  <Save x={x} compact />
                </div>
              ))}
            </div>
          </Card>
        </>
      ) : (
        <Card width="100%">
          <div className="empty">
            <Heading level={3}>
              {mode === 2
                ? "要復習の問題はありません"
                : "該当する問題がありません"}
            </Heading>
            <p>
              {mode === 2
                ? "間違えた問題がここに追加されます。"
                : "分野や年度などの条件を変更してください。"}
            </p>
            <Button variant="primary" label="分野別演習へ" onClick={back} />
          </div>
        </Card>
      )}
    </section>
  );
}
function Stats({ start, settings }) {
  const events = all
    .flatMap((x) => log(x).map((z) => ({ ...z, x })))
    .sort((a, b) => b.time - a.time);
  return (
    <div className="stack">
      <Card width="100%">
        <div className="stack">
          <div className="line">
            <strong>
              累計 {events.length} 回　正答率{" "}
              {events.length
                ? pct(events.filter((e) => e.ok).length, events.length) + "%"
                : "—"}
            </strong>
            <Button label="記録の管理" variant="secondary" onClick={settings} />
          </div>
          {cats.map((s, i) => {
            const a = all.filter((x) => i === x.c),
              n = a.filter(correct).length;
            return (
              <div key={s}>
                <div className="line">
                  <span>{s}</span>
                  <small>
                    {n} / {a.length} 問
                  </small>
                </div>
                <Progress label={s} value={n} max={a.length} />
              </div>
            );
          })}
        </div>
      </Card>
      <Heading level={3}>解答履歴</Heading>
      <Card padding={0} width="100%">
        <div className="rows">
          {events.length ? (
            events.map(({ x, time, answer, ok, id }) => (
              <Item
                key={x.id + id}
                onClick={() => start([x], 0)}
                label={
                  <span>
                    {x.t}{" "}
                    <Badge
                      label={ok ? "正解" : "誤答"}
                      variant={ok ? "success" : "error"}
                    />
                  </span>
                }
                description={
                  <span className="sub">
                    {info(x)}
                    <br />
                    {fmt(time)}　選択 {[...answer].join("・")} ／ 正答{" "}
                    {[...x.a].join("・")}
                  </span>
                }
                descriptionLines={3}
              />
            ))
          ) : (
            <p className="empty">まだ解答がありません。</p>
          )}
        </div>
      </Card>
    </div>
  );
}
function Exercise({
  queue,
  index,
  move,
  leave,
}: {
  queue: Question[];
  index: number;
  move: (n: number) => void;
  leave: () => void;
}) {
  const x = queue[index],
    m = x.a.length;
  const [picks, setPicks] = useState<string[]>([]);
  const [result, setResult] = useState<boolean | null>(null);
  const [media, setMedia] = useState("");
  const [missing, setMissing] = useState(false);
  const [jump, setJump] = useState("解答へ");
  const answer = useRef<HTMLDivElement>(null),
    feedback = useRef<HTMLDivElement>(null),
    actions = useRef<HTMLDivElement>(null);
  const locked = useRef(false);
  const graded = result !== null;
  function measure() {
    if (!answer.current || !actions.current) return;
    const rect = answer.current.getBoundingClientRect();
    setJump(
      scrollY < 5 && rect.bottom <= actions.current.getBoundingClientRect().top
        ? "拡大"
        : scrollY > 4 && rect.top < innerHeight - 96
          ? "問題へ"
          : "解答へ",
    );
  }
  useLayoutEffect(() => {
    scrollTop();
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      removeEventListener("scroll", measure);
    };
  }, []);
  useLayoutEffect(() => {
    if (graded)
      feedback.current?.scrollIntoView({
        block: mobile.matches ? "start" : "nearest",
      });
  }, [graded]);
  function select(i: number, v: string) {
    if (locked.current) return;
    const a = x.u
      ? picks.includes(v)
        ? picks.filter((k) => k !== v)
        : [...picks, v]
      : picks.slice();
    if (!x.u) a[i] = v;
    setPicks(a);
    if (a.filter(Boolean).length === m) {
      locked.current = true;
      setResult(grade(x, a.join("")));
    }
  }
  function retry() {
    setPicks([]);
    setResult(null);
    locked.current = false;
    scrollTop();
  }
  function toggleView() {
    if (graded) retry();
    else if (jump === "拡大") setMedia(x.id);
    else if (jump === "問題へ") scrollTop();
    else answer.current?.scrollIntoView();
  }
  return (
    <div className="exercise">
      <div className="sticky">
        <Toolbar
          label="演習"
          startContent={
            <Button
              label="一覧へ"
              variant="ghost"
              icon={<Icon name="prev" />}
              onClick={leave}
            />
          }
          centerContent={
            <strong>
              {index + 1} / {queue.length} 問
            </strong>
          }
          endContent={<Save x={x} />}
        />
        <Progress value={index + 1} max={queue.length} label="問題の位置" />
      </div>
      <div className="study">
        <Card width="100%" padding={0}>
          <div className="line paperTitle">
            <div>
              <small>{info(x)}</small>
              <Heading level={3}>{x.t}</Heading>
            </div>
            <div className="tools">
              <Button
                label="原子量表"
                variant="secondary"
                onClick={() =>
                  setMedia(
                    "t" + x.id.slice(0, 2) + (x.id.endsWith("-r") ? "-r" : ""),
                  )
                }
              />
              <IconButton
                label="問題を拡大"
                variant="ghost"
                icon={<Icon name="expand" />}
                onClick={() => setMedia(x.id)}
              />
            </div>
          </div>
          <button className="paper" onClick={() => setMedia(x.id)}>
            <img
              src={"img/" + x.id + ".webp"}
              alt={info(x) + " " + x.t + "の問題"}
              onLoad={() => {
                measure();
                setMissing(false);
              }}
              onError={() => setMissing(true)}
            />
          </button>
          {missing && (
            <Banner
              status="warning"
              title="画像を取得できません"
              description="通信を確認し、再読み込みしてください。"
              endContent={
                <Button
                  label="再試行"
                  onClick={() => {
                    const img =
                      document.querySelector<HTMLImageElement>(".paper img");
                    if (img) img.src = img.src;
                  }}
                />
              }
            />
          )}
        </Card>
        <aside>
          <Card padding={0} width="100%">
            <div className="answers" ref={answer}>
              <Heading level={3}>
                {x.u
                  ? m + "つ選択（順不同）"
                  : m > 1
                    ? "解答欄ごとに選択"
                    : "解答を選択"}
              </Heading>
              {range(x.u ? 1 : m).map((i) => (
                <div key={i}>
                  {m > 1 && !x.u && (
                    <small>解答 {+x.id.split("-")[2] + i}</small>
                  )}
                  <div
                    className="choices"
                    style={{
                      gridTemplateColumns:
                        "repeat(" +
                        (x.n === 5 ? 5 : x.n === 6 ? 3 : 4) +
                        ", minmax(0,1fr))",
                    }}
                  >
                    {range(x.n).map((j) => {
                      const v = String(j + 1),
                        on = x.u ? picks.includes(v) : picks[i] === v,
                        yes = x.u ? x.a.includes(v) : x.a[i] === v;
                      return (
                        <SelectableCard
                          label={v}
                          width="100%"
                          padding={0}
                          key={v}
                          isSelected={on}
                          isDisabled={graded}
                          onChange={() => select(i, v)}
                          className={
                            graded
                              ? yes
                                ? "right"
                                : on
                                  ? "incorrect"
                                  : ""
                              : on
                                ? "chosen"
                                : ""
                          }
                        >
                          <strong>{v}</strong>
                        </SelectableCard>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            {graded && (
              <div className="result" role="status" ref={feedback}>
                <Banner
                  status={result ? "success" : "error"}
                  title={
                    (result ? "正解！" : "不正解") +
                    "　正答　" +
                    [...x.a].join("・")
                  }
                  description={
                    "あなたの解答　" +
                    picks.join("・") +
                    "　／　" +
                    log(x).length +
                    " 回目"
                  }
                />
                <Heading level={3}>考え方</Heading>
                <p>{x.e[0]}</p>
                {compounds[x.id] ? (
                  <section className="structures">
                    <Heading level={4}>構造式</Heading>
                    <small>
                      元素記号のない線の端と折れ点が炭素です。炭素につく水素は省略しています。タップで拡大できます。
                    </small>
                    <div className="molecules">
                      {compounds[x.id].map((name) => (
                        <button
                          key={name}
                          onClick={() => setMedia(name)}
                          aria-label={name + "の構造式を拡大"}
                        >
                          <img src={formulaSrc(name)} alt="" />
                          <span>{name}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                ) : (
                  !x.id.endsWith("-r") &&
                  x.c !== 3 &&
                  diagram(x) && (
                    <div dangerouslySetInnerHTML={{ __html: diagram(x) }} />
                  )
                )}
                {x.e
                  .slice(1)
                  .flatMap((s) => s.split(/(?:　+|(?<=。))(?=[①-⑨])/u))
                  .map((s, i) => (
                    <div className="formula" key={i}>
                      {s}
                    </div>
                  ))}
              </div>
            )}
          </Card>
          <div className="actions" ref={actions}>
            <Button
              label="前の問題"
              variant="secondary"
              size="lg"
              isDisabled={index === 0}
              onClick={() => move(index - 1)}
            />
            <Button
              className={graded ? "" : "jump"}
              label={graded ? "解き直す" : jump}
              size="lg"
              variant="secondary"
              onClick={toggleView}
            />
            <Button
              variant="primary"
              label={index === queue.length - 1 ? "一覧へ" : "次の問題"}
              size="lg"
              onClick={() =>
                index === queue.length - 1 ? leave() : move(index + 1)
              }
            />
          </div>
        </aside>
      </div>
      {media && (
        <Lightbox
          isOpen
          hasZoom
          onOpenChange={(open) => {
            if (!open) setMedia("");
          }}
          media={{
            src: drawings[media] ? formulaSrc(media) : "img/" + media + ".webp",
            alt: drawings[media] ? media : media === x.id ? x.t : "原子量表",
          }}
        />
      )}
    </div>
  );
}
function SyncPanel({ close }) {
  const [loaded, setLoaded] = useState("loading");
  const linked = !!drive.account;
  useEffect(() => {
    if (!drive.ready)
      drive.loadGoogle().then(
        () => setLoaded("ok"),
        () => setLoaded("error"),
      );
  }, [drive.ready]);
  return (
    <div className="stack">
      <Banner
        status={drive.status === "同期済み" ? "success" : "info"}
        title={drive.status}
        description={
          drive.account || "現在はこのブラウザだけに保存しています。"
        }
      />
      {drive.lastSync && <small>最終成功　{drive.lastSync}</small>}
      {location.origin !== "https://smdast.github.io" ? (
        <p>
          Google同期は
          <a href="https://smdast.github.io/center-chemistry/">公開サイト</a>
          で利用できます。
        </p>
      ) : (
        <>
          <p>
            同じGoogleアカウントで接続すると、解答履歴・復習対象・保存した問題をGoogleドライブのアプリ専用領域で共有できます。
          </p>
          {drive.status === "アカウントを確認" && (
            <p>
              前回と異なるアカウントです。切り替えるにはログアウトしてください。
            </p>
          )}
          {drive.ready ? (
            <Button
              variant="primary"
              size="lg"
              label="今すぐ同期"
              onClick={() => drive.sync()}
            />
          ) : (
            <Button
              variant="primary"
              size="lg"
              label={
                loaded === "error"
                  ? "認証の読込に失敗しました。開き直してください"
                  : linked
                    ? "同期を再開"
                    : "Googleアカウントで接続"
              }
              isLoading={drive.busy || loaded === "loading"}
              isDisabled={loaded !== "ok"}
              onClick={drive.connect}
            />
          )}
          <p>
            接続中は解答・保存のたびに同期します。認証期限が切れたら「同期を再開」を押してください。未送信の記録もまとめて同期します。
          </p>
          {linked && (
            <>
              <Button
                label="ログアウト"
                variant="secondary"
                onClick={() => {
                  drive.logout();
                  close();
                }}
              />
              <small>ログアウトすると端末のみの記録に戻ります。</small>
            </>
          )}
        </>
      )}
      <a href="privacy.html" target="_blank" rel="noopener">
        プライバシーポリシー
      </a>
    </div>
  );
}
function Settings({ setSheet, home }) {
  const [error, setError] = useState("");
  const [appearance, setAppearance] = useState(
    document.documentElement.dataset.appearance || "auto",
  );
  function changeAppearance(mode: string) {
    try {
      localStorage.setItem("chem.appearance.v1", mode);
      window.dispatchEvent(new Event("appearance"));
      setAppearance(mode);
    } catch {
      setError("表示設定を保存できませんでした。");
    }
  }
  useEffect(() => {
    offline.checkOffline();
  }, []);
  async function importFile(file: File | File[] | null) {
    if (!file || Array.isArray(file)) return;
    const k = storageKey;
    try {
      const text = await file.text();
      if (k === storageKey && restore(text)) {
        setSheet(null);
        home(2);
      }
    } catch {
      setError("記録ファイルを読み込めません。形式を確認してください。");
    }
  }
  return (
    <div className="stack">
      <Heading level={3}>外観</Heading>
      <SegmentedControl
        layout="fill"
        size="lg"
        label="外観"
        value={appearance}
        onChange={changeAppearance}
      >
        <SegmentedControlItem label="自動" value="auto" />
        <SegmentedControlItem label="ライト" value="light" />
        <SegmentedControlItem label="ダーク" value="dark" />
      </SegmentedControl>
      <small>「自動」は端末の外観に合わせます。</small>
      <Button
        label="Google同期の設定"
        size="lg"
        variant="secondary"
        onClick={() => setSheet("sync")}
      />
      {!matchMedia("(display-mode: standalone)").matches &&
        !(navigator as any).standalone && (
          <>
            <Heading level={3}>ホーム画面に追加</Heading>
            {offline.installEvent && (
              <Button
                variant="primary"
                label="アプリをインストール"
                onClick={offline.installApp}
              />
            )}
            <p>
              iPhoneではSafariの共有メニュー、AndroidではChromeの「︙」から「ホーム画面に追加」を選べます。
            </p>
          </>
        )}
      <Heading level={3}>オフライン演習</Heading>
      <p>
        問題画像と原子量表を保存します。アプリではホーム画面から起動して保存してください。
      </p>
      <Progress
        value={offline.saved}
        max={offline.imageCount}
        label="保存状況"
      />
      <small role="status">{offline.offlineStatus}</small>
      <Button
        variant="primary"
        label="全問を保存（約29 MB）"
        isLoading={offline.downloading}
        isDisabled={!offline.available}
        onClick={offline.downloadAll}
      />
      <Heading level={3}>記録の管理</Heading>
      <Button label="記録をダウンロード" variant="secondary" onClick={backup} />
      <p>
        ファイルの内容は現在の記録に統合され、同期中はGoogleドライブにも反映されます。
      </p>
      <FileInput
        label="記録を読み込む"
        mode="input"
        accept=".json"
        value={null}
        onChange={importFile}
        placeholder="JSONファイルを選択"
      />
      {error && <Banner title={error} status="error" />}
    </div>
  );
}
function Panel({ sheet, setSheet, home, phone }) {
  const title = sheet === "sync" ? "Google同期" : "設定",
    close = () => setSheet(null);
  const body = (
    <div className="panel" key={title}>
      <div className="line">
        <Heading level={2}>{title}</Heading>
        <IconButton
          label="閉じる"
          variant="ghost"
          icon={<Icon name="close" />}
          onClick={close}
        />
      </div>
      {sheet === "sync" ? (
        <SyncPanel close={close} />
      ) : (
        <Settings setSheet={setSheet} home={home} />
      )}
    </div>
  );
  const props = {
    isOpen: true,
    onOpenChange: (open) => {
      if (!open) close();
    },
  };
  return phone ? (
    <BottomSheet {...props} label={title} height="hug" padding={0}>
      {body}
    </BottomSheet>
  ) : (
    <Dialog {...props} aria-label={title} width={480} padding={0}>
      {body}
    </Dialog>
  );
}
function App() {
  const phone = usePhone();
  const [tab, setTab] = useState(0),
    [catalog, setCatalog] = useState(false),
    [filter, setFilter] = useState<Filter>(blank);
  const [sheet, setSheet] = useState<Sheet>(null);
  const connected = drive.ready;
  useEffect(() => {
    if (connected) setSheet((s) => (s === "sync" ? null : s));
  }, [connected]);
  const [queue, setQueue] = useState<Question[]>([]),
    [index, setIndex] = useState(0);
  const [quick, setQuick] = useState(false);
  const scroll = useRef(0),
    returnId = useRef("");
  const miss = all.filter(wrong).length;
  const studying = queue.length > 0;
  function home(i: number) {
    setTab(i);
    setCatalog(false);
    setFilter({ ...blank, mode: i === 1 ? 2 : 0 });
    setQueue([]);
    scrollTop();
  }
  function backToSubjects() {
    setTab(0);
    setCatalog(false);
    setFilter({ ...blank, exam: filter.exam });
    scrollTop();
  }
  function open(cat: number) {
    setFilter({ ...blank, exam: filter.exam, cat });
    setCatalog(true);
    scrollTop();
  }
  function start(list: Question[], i: number, fresh = false) {
    scroll.current = window.scrollY;
    setQuick(fresh);
    setQueue(list);
    setIndex(i);
  }
  function leave() {
    if (quick) {
      setCatalog(true);
      setFilter({
        ...blank,
        exam: filter.exam,
        mode: pool.some((x) => !last(x)) ? 1 : 0,
      });
    }
    returnId.current = queue[index].id;
    setQueue([]);
  }
  useLayoutEffect(() => {
    if (!studying && returnId.current) {
      const row = document.getElementById("row-" + returnId.current);
      if (row) row.scrollIntoView({ block: "center" });
      else window.scrollTo(0, quick ? 0 : scroll.current);
      returnId.current = "";
    }
  }, [studying]);
  const pool = inExam(filter.exam);
  const fresh = pool.filter((x) => !last(x));
  return (
    <div className="shell">
      {warning && <Banner status="warning" title={warning} />}
      {studying ? (
        <Exercise
          key={queue[index].id}
          queue={queue}
          index={index}
          leave={leave}
          move={setIndex}
        />
      ) : (
        <>
          <header className="line">
            <button className="brand" onClick={() => home(0)}>
              <img alt="" src="icon-180.png" />
              化学演習室
            </button>
            <Navigation tab={tab} home={home} miss={miss} phone={phone} />
            <div className="tools">
              <Button
                label={drive.status}
                variant="secondary"
                size={phone ? "sm" : "md"}
                icon={phone ? undefined : <Icon name="cloud" />}
                onClick={() =>
                  drive.canResume ? drive.connect() : setSheet("sync")
                }
              />
              <IconButton
                label="設定と記録の管理"
                size="lg"
                variant="ghost"
                icon={<Icon name="gear" />}
                onClick={() => setSheet("settings")}
              />
            </div>
          </header>
          <main className="stack">
            {catalog ? (
              <div className="line">
                <Button
                  label="分野に戻る"
                  variant="ghost"
                  icon={<Icon name="prev" />}
                  onClick={backToSubjects}
                />
                <Heading level={3}>{cats[filter.cat] || "全問題"}</Heading>
              </div>
            ) : (
              <div className="hero">
                <div>
                  <small>センター試験　化学Ⅰ・化学　2011 – 2020</small>
                  <Heading level={1}>{tabs[tab]}</Heading>
                  {tab === 1 && (
                    <p>
                      正解すると要復習から外れます。過去の誤答はいつでも解き直せます。
                    </p>
                  )}
                </div>
                <Summary miss={miss} home={home} />
              </div>
            )}
            {tab === 0 && !catalog ? (
              <>
                <Exam
                  value={filter.exam}
                  change={(exam) => setFilter({ ...blank, exam })}
                />
                {filter.exam === "extra" && (
                  <small>追試験　2012–2020年 ／ 260問</small>
                )}
                {fresh.length > 0 && (
                  <Button
                    variant="primary"
                    label="未回答から始める"
                    size="lg"
                    width="100%"
                    endContent={<Icon name="arrow" />}
                    onClick={() => start(fresh, 0, true)}
                  />
                )}
                <Subjects open={open} pool={pool} />
              </>
            ) : tab === 2 ? (
              <Stats start={start} settings={() => setSheet("settings")} />
            ) : (
              <Catalog
                filter={filter}
                setFilter={setFilter}
                review={tab === 1}
                start={start}
                back={backToSubjects}
              />
            )}
          </main>
          <footer>
            出典　大学入試センター試験　2011–2014 化学Ⅰ ／ 2015–2020 化学
            <br />
            本試験297問と追試験260問（2012–2020年）の全557問。解説・図は本サイト独自のものです。
            <br />
            記録はこのブラウザに保存されます。Google同期で他の端末でも学習を続けられます。
            <br />
            <a href="privacy.html">プライバシーポリシー</a>
          </footer>
        </>
      )}
      {sheet && (
        <Panel sheet={sheet} setSheet={setSheet} home={home} phone={phone} />
      )}
    </div>
  );
}
function Root() {
  useSyncExternalStore(subscribe, snapshot);
  return <App key={storageKey} />;
}
createRoot(document.getElementById("root")!).render(<Root />);
