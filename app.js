import { lessons, mountLessonWidget } from "./course.js";
import { icons, instrumentCover, drawThumb } from "./art.js";
import { glossary } from "./glossary.js";
import { tracks, trackBrief } from "./tracks.js";
const main = document.querySelector("main");
const groups = [...new Set(lessons.map((l) => l.group))];
const groupMeta = [
  [
    "layers",
    "Start with the zookeeper question. Follow a sentence through tokens, embeddings, attention and sampling.",
  ],
  [
    "route",
    "Train a weight, change the examples and use fresh tests to see whether the change helped.",
  ],
  [
    "chip",
    "Move from arithmetic to silicon. Measure the tradeoffs in memory, precision and optical links.",
  ],
  [
    "tune",
    "Trace an API request, compact a conversation and spend your token budget on evidence that matters.",
  ],
];
const labs = [
  [
    "chat",
    "Conversation",
    "Predict the next token.",
    "How does one sentence change a destination recommendation?",
  ],
  [
    "code",
    "Coding",
    "Turn a brief into code.",
    "How does an explicit contract change generated code and its test results?",
  ],
  [
    "image",
    "Image",
    "Shape a scene with words.",
    "How do the prompt, guidance and starting noise shape an image?",
  ],
  [
    "video",
    "Video",
    "Keep motion consistent.",
    "How do motion instructions and a shared timeline affect successive frames?",
  ],
  [
    "audio",
    "Audio",
    "Hear a prompt take shape.",
    "How do instrument, pitch and timing become a signal you can hear?",
  ],
];
const cap = String,
  esc = (s) =>
    cap(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
const pageLink = (id) => (id.startsWith("lab/") ? "#/" + id : "#/lesson/" + id);
const key = "learn-how-ai-works-v1";
let progress = { lessons: [], labs: [], last: "" },
  storageAvailable = true;
try {
  const p = JSON.parse(localStorage.getItem(key) || "{}");
  for (const field of ["lessons", "labs"])
    if (Array.isArray(p?.[field]))
      progress[field] = [...new Set(p[field])].filter((id) =>
        field === "lessons"
          ? lessons.some((l) => l.id === id)
          : labs.some((l) => l[0] === id),
      );
  if (lessons.some((l) => l.id === p?.last)) progress.last = p.last;
} catch {
  storageAvailable = false;
}
function sync() {
  try {
    localStorage.setItem(key, JSON.stringify(progress));
  } catch {
    storageAvailable = false;
  }
  meter();
}
function meter() {
  document.documentElement.style.setProperty(
    "--progress",
    ((progress.lessons.length + progress.labs.length) /
      (lessons.length + labs.length)) *
      100 +
      "%",
  );
}
function finish(kind, id) {
  if (!progress[kind].includes(id)) {
    progress[kind].push(id);
    sync();
  }
}
function nextId() {
  return (
    lessons.find((l) => !progress.lessons.includes(l.id))?.id || lessons[0].id
  );
}
let cleanup = () => {},
  serial = 0;
const observers = [];
function observe(el, fn) {
  if (!el) return;
  fn();
  const ob = new ResizeObserver(fn);
  ob.observe(el);
  observers.push(ob);
}
const crumbs = (links) =>
  '<div class="crumbs"><a href="#/">Overview</a>' +
  links
    .map(([name, href]) =>
      href
        ? '<a href="' + href + '">' + esc(name) + "</a>"
        : "<span>" + esc(name) + "</span>",
    )
    .join("") +
  "</div>";
function head(title, desc, links) {
  return (
    '<div class="pagehead">' +
    crumbs(links || [[title]]) +
    "<h1>" +
    esc(title) +
    '</h1><p class="deck">' +
    esc(desc) +
    "</p></div>"
  );
}
function cta(href, label, icon = "") {
  return (
    '<a class="button" href="' +
    href +
    '">' +
    (icon ? icons(icon, 17) : "") +
    esc(label) +
    "</a>"
  );
}
function labCards() {
  return (
    '<div class="labgrid">' +
    labs
      .map(
        ([id, name, desc]) =>
          '<a class="labcard" href="#/lab/' +
          id +
          '"><canvas data-art="' +
          id +
          '" aria-hidden="true"></canvas><div class="labcopy"><h3>' +
          icons(id, 18) +
          name +
          "</h3><p>" +
          desc +
          "</p></div></a>",
      )
      .join("") +
    "</div>"
  );
}
function cardArt() {
  main
    .querySelectorAll("canvas[data-art]")
    .forEach((el) => observe(el, () => drawThumb(el, el.dataset.art)));
}
function home() {
  main.innerHTML = `<section class="hero"><div class="herocopy"><div class="eyebrow">${icons("book", 16)} Interactive field guide</div><h1>Open the<br> <em>black box.</em></h1><p>Learn how AI works by changing its inputs and watching what happens inside.</p><div class="actions">${cta("#/lesson/" + nextId(), progress.lessons.length ? "Continue learning" : "Start learning", "play")}<a class="linkbtn" href="#/lab/chat/live">Try the zoo demo</a></div></div><div class="coverart"><canvas id="cover" role="img" aria-label="Exploded schematic showing signals above layers of weights and silicon"></canvas><div class="covercaption">MODEL LAYERS · SCHEMATIC</div></div></section><section class="block"><div class="sectionhead"><div><h2>Simulation labs</h2><p>Change a prompt and compare the outputs side by side.</p></div><a class="smalllink" href="#/labs">Explore the labs</a></div>${labCards()}</section><section class="block courseband"><div class="coursemark">${icons("route", 25)}</div><div><h2>Your learning path</h2><p>20 hands-on lessons, from a first prediction to a better prompt.</p></div><a class="secondary" href="#/path">View curriculum</a></section>`;
  cleanup = instrumentCover(document.querySelector("#cover"));
  cardArt();
}
function chapters(track = "") {
  return groups
    .map(
      (g, i) =>
        `<section class="chapter"><div class="chaphead"><div class="groupmark">${icons(groupMeta[i][0], 24)}</div><div><div class="eyebrow">Chapter ${i + 1}</div><h2>${esc(g)}</h2></div></div><p class="chapterdesc">${groupMeta[i][1]}</p><ol>${lessons
          .filter((l) => l.group === g)
          .map(
            (l) =>
              `<li><a href="#/lesson/${l.id}${track ? "/" + track : ""}"><span class="num">${String(lessons.indexOf(l) + 1).padStart(2, "0")}</span>${esc(l.title)}${progress.lessons.includes(l.id) ? '<span class="done" aria-label="Completed">✓</span>' : ""}</a></li>`,
          )
          .join("")}</ol></section>`,
    )
    .join("");
}
function pathPage() {
  main.innerHTML =
    head(
      "Learning path",
      "Start with a prediction you can count by hand. Each lesson adds one idea, an experiment and a question you can answer from what you observed.",
    ) +
    '<div class="pathgrid">' +
    chapters() +
    '</div><section class="reading"><h2>Study through one medium</h2><p>Take the same foundations from the point of view of a writer, programmer, visual artist, filmmaker or musician.</p>' +
    trackNav() +
    "</section>" +
    labNext(
      "Apply what you learned",
      "Compare the same prompt across two runs, then explain which change caused the difference.",
      "#/labs",
      "Open the labs",
    );
}
function labNext(title, body, url, label) {
  return (
    '<section class="courseband onward"><div class="coursemark">' +
    icons("route", 24) +
    "</div><div><h2>" +
    esc(title) +
    "</h2><p>" +
    esc(body) +
    '</p></div><a class="secondary" href="' +
    url +
    '">' +
    esc(label) +
    "</a></section>"
  );
}
function trackNav() {
  return (
    '<div class="labnav">' +
    labs
      .map(
        ([id, n]) =>
          '<a href="#/track/' + id + '">' + icons(id, 16) + n + "</a>",
      )
      .join("") +
    "</div>"
  );
}
function trackPage(id) {
  const t = tracks[id];
  main.innerHTML =
    head(t.name + " learning path", t.intent, [
      ["Learning path", "#/path"],
      [t.name],
    ]) +
    '<section class="reading"><h2>Follow the experiment</h2><p>Each of the 20 lessons includes an application to ' +
    t.name.toLowerCase() +
    '. Practice in the guided lab, then test a short prompt against a longer one in the microscope.</p><div class="actions">' +
    cta("#/lesson/" + nextId() + "/" + id, "Start this path", "play") +
    '<a class="smalllink" href="#/lab/' +
    id +
    '">Open the lab</a></div></section><div class="pathgrid">' +
    chapters(id) +
    "</div>";
}
function routeAside(l, track = "") {
  return `<aside class="lessonaside"><a class="smalllink" href="#/path">All 20 lessons</a><div class="asidegroups">${groups
    .map(
      (g) =>
        `<details ${g === l.group ? "open" : ""}><summary>${g}</summary><div class="sidelinks">${lessons
          .filter((x) => x.group === g)
          .map(
            (x) =>
              `<a href="#/lesson/${x.id}${track ? "/" + track : ""}" ${x.id === l.id ? 'aria-current="step"' : ""}><span class="num">${String(lessons.indexOf(x) + 1).padStart(2, "0")}</span>${esc(x.title)}${progress.lessons.includes(x.id) ? '<span class="done">✓</span>' : ""}</a>`,
          )
          .join("")}</div></details>`,
    )
    .join("")}</div></aside>`;
}
function lessonPage(l, track = "") {
  const i = lessons.indexOf(l),
    check = l.check,
    next = lessons[i + 1],
    links = l.sources
      .map(
        (s) =>
          '<a target="_blank" rel="noreferrer" href="' +
          esc(s.url) +
          '">' +
          esc(s.title) +
          "</a>",
      )
      .join("");
  main.innerHTML =
    '<div class="lessonlayout">' +
    routeAside(l, track) +
    '<article class="lesson"><div class="lessonbody"><div class="eyebrow">' +
    esc(l.group) +
    " · Lesson " +
    (i + 1) +
    " of " +
    lessons.length +
    "</div><h1>" +
    esc(l.title) +
    '</h1><p class="intro">' +
    esc(l.explain) +
    '</p><div class="analogy"><strong>Picture it</strong><p>' +
    esc(l.analogy) +
    "</p></div><h3>Worked example</h3><p>" +
    esc(l.example) +
    "</p>" +
    (track
      ? '<aside class="tracknote"><div class="eyebrow">' +
        icons(track, 15) +
        tracks[track].name +
        " application</div><strong>" +
        esc(trackBrief(track, i)[0]) +
        "</strong><p>" +
        esc(trackBrief(track, i)[1]) +
        "</p></aside>"
      : "") +
    '<h3>Run the experiment</h3><p class="do">' +
    esc(l.tryIt) +
    '</p><div id="lessonwidget"></div><details><summary>Sources for this lesson</summary><div class="sourceslinks">' +
    links +
    '</div></details></div><section class="quiz"><div class="eyebrow">Knowledge check</div><h2 style="margin-top:9px">' +
    esc(check.question) +
    '</h2><div class="choices">' +
    check.options
      .map(
        (o, i) =>
          '<button class="choice" data-choice="' +
          i +
          '" aria-pressed="false">' +
          esc(o) +
          "</button>",
      )
      .join("") +
    '</div><p class="feedback" role="status"></p></section><div class="nextlesson"><a class="smalllink" href="#/path">Learning path</a>' +
    cta(
      next
        ? "#/lesson/" + next.id + (track ? "/" + track : "")
        : track
          ? "#/lab/" + track
          : "#/labs",
      next ? "Next lesson" : "Explore the lab",
    ) +
    "</div></article></div>";
  const release = mountLessonWidget(document.querySelector("#lessonwidget"), l);
  if (typeof release === "function") cleanup = release;
  main.querySelectorAll("[data-choice]").forEach(
    (b) =>
      (b.onclick = () => {
        const correct = Number(b.dataset.choice) === check.answer;
        main
          .querySelectorAll("[data-choice]")
          .forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        main.querySelector(".feedback").textContent = correct
          ? "Correct. " + check.why
          : "Try the experiment again. " + l.tryIt;
        if (correct) {
          finish("lessons", l.id);
          main.querySelector(".asidegroups").outerHTML = (() => {
            const d = document.createElement("div");
            d.innerHTML = routeAside(l, track);
            return d.querySelector(".asidegroups").outerHTML;
          })();
        }
      }),
  );
  progress.last = l.id;
  sync();
}
function labNav(id) {
  return (
    '<nav aria-label="Choose a medium" class="labnav">' +
    labs
      .map(
        ([k, n]) =>
          '<a href="#/lab/' +
          k +
          '" ' +
          (id === k ? 'aria-current="page"' : "") +
          ">" +
          icons(k, 16) +
          n +
          "</a>",
      )
      .join("") +
    "</nav>"
  );
}
function labsPage() {
  main.innerHTML =
    head(
      "Simulation labs",
      "Start with the conversation lab to see the zookeeper example. Then carry the same experiment into code, pictures, motion and sound.",
    ) +
    labCards() +
    labNext(
      "A pretrained model, on your device",
      "Measure how a real language model scores the same answer prefix before and after you add context.",
      "#/lab/chat/live",
      "Open model microscope",
    );
  cardArt();
}
async function labPage(lab, live, epoch) {
  const [id, name, , desc] = lab,
    isText = id === "chat" || id === "code";
  main.innerHTML =
    head(name + " lab", desc, [["Labs", "#/labs"], [name]]) +
    labNav(id) +
    ('<nav class="modebar" aria-label="Experiment type"><a href="#/lab/' +
      id +
      '" ' +
      (!live ? 'aria-current="page"' : "") +
      '>Guided experiment</a><a href="#/lab/' +
      id +
      '/live" ' +
      (live ? 'aria-current="page"' : "") +
      ">" +
      (isText ? "Pretrained model microscope" : "Neural model microscope") +
      "</a></nav>") +
    '<div id="instrument" aria-busy="true"></div><div id="labfinish"></div>' +
    labNext(
      "Learn through " + name.toLowerCase(),
      tracks[id].intent,
      "#/track/" + id,
      "View this path",
    );
  const el = document.querySelector("#instrument"),
    onComplete = () => {
      finish("labs", id);
      const idx = labs.indexOf(lab);
      document.querySelector("#labfinish").innerHTML = labNext(
        name + " lab complete",
        idx < 4
          ? "Apply the same comparison in the next medium."
          : "Review the lessons and labs you have completed.",
        idx < 4 ? "#/lab/" + labs[idx + 1][0] : "#/progress",
        idx < 4
          ? "Open " + labs[idx + 1][1].toLowerCase() + " lab"
          : "Your progress",
      );
    };
  try {
    const m = await (live
      ? isText
        ? import("./live.js")
        : import("./neural-media.js")
      : isText
        ? import("./language.js")
        : import("./media.js"));
    if (epoch !== serial) return;
    cleanup =
      (live
        ? isText
          ? m.mountLive(el, id)
          : m.mountNeuralMedia(el, id)
        : isText
          ? m.mountLanguage(el, id, { onComplete })
          : m.mountMedia(el, id, { onComplete })) || (() => {});
    el.setAttribute("aria-busy", "false");
    if (progress.labs.includes(id)) onComplete();
  } catch (e) {
    if (epoch !== serial) return;
    el.setAttribute("aria-busy", "false");
    el.innerHTML =
      '<p class="status">This instrument could not load. <button class="secondary" id="retry">Retry</button></p>';
    document.querySelector("#retry").onclick = render;
    console.error(e);
  }
}
function glossaryPage() {
  main.innerHTML =
    head(
      "Glossary",
      "Look up a term, then jump to the experiment that makes it concrete.",
    ) +
    '<div class="listfilters"><label class="searchbox">' +
    icons("search") +
    '<input type="search" aria-label="Search glossary" placeholder="Search terms or definitions"></label><span class="sectionmeta" id="count" aria-live="polite"></span></div><div class="glossgrid" id="terms"></div>';
  const input = main.querySelector("input");
  const show = () => {
    const q = input.value.trim().toLowerCase(),
      results = glossary
        .filter(([term, def]) => (term + " " + def).toLowerCase().includes(q))
        .sort((a, b) => a[0].localeCompare(b[0]));
    document.querySelector("#count").textContent = results.length + " terms";
    document.querySelector("#terms").innerHTML =
      results
        .map(
          ([term, def, id]) =>
            '<article class="glossitem"><h2>' +
            esc(term) +
            "</h2><p>" +
            esc(def) +
            '</p><a class="smalllink" href="' +
            pageLink(id) +
            '">See it in action</a></article>',
        )
        .join("") ||
      '<p class="empty">No matching terms. Try “memory” or “token”.</p>';
  };
  input.oninput = show;
  show();
}
function progressPage() {
  const block = (field, count, total) =>
    '<div class="panel"><h2>' +
    field +
    '</h2><strong class="progbig">' +
    count +
    " / " +
    total +
    '</strong><div class="meter"><i style="width:' +
    (100 * count) / total +
    '%"></i></div></div>';
  main.innerHTML =
    head(
      "Your progress",
      storageAvailable
        ? "Your completed checks and labs are saved in this browser."
        : "Browser storage is unavailable. Progress is available for this visit.",
    ) +
    '<div class="progressgrid">' +
    block("Lesson checks", progress.lessons.length, lessons.length) +
    block("Guided labs", progress.labs.length, labs.length) +
    "</div>" +
    labNext(
      "Continue your learning path",
      lessons.find((l) => l.id === nextId()).title,
      "#/lesson/" + nextId(),
      "Open lesson",
    ) +
    '<section class="reading"><h2>Guided lab record</h2><ul class="cleanlist">' +
    labs
      .map(
        ([id, n]) =>
          '<li><a href="#/lab/' +
          id +
          '">' +
          n +
          "</a> · " +
          (progress.labs.includes(id) ? "Completed" : "Available") +
          "</li>",
      )
      .join("") +
    "</ul></section>";
}
function sourcesPage() {
  main.innerHTML =
    head(
      "Research & model notes",
      "Each lesson links to the paper, technical report or documentation behind the experiment. Separate measurements, simplified models and hardware projections as you read.",
    ) +
    '<div class="notesgrid"><section class="panel"><h2>Guided language labs</h2><p>Small models learn from bundled examples in the browser. Probabilities are calculated from their learned weights. You can inspect the training pairs and the vocabulary.</p></section><section class="panel"><h2>Pretrained microscope</h2><p>Download public weights to run neural inference on this device. The instrument labels saved measurements and fresh results. No API key is required for local prediction.</p><a class="smalllink" href="#/lab/chat/live">Open microscope</a></section><section class="panel"><h2>Media instruments</h2><p>Small trained models select scene, movement and sound features. A renderer turns the features into pixels, frames or audio. The inspector shows where each stage begins. The neural microscope uses separately trained networks to generate pixels, frames and audio samples directly.</p></section></div>' +
    groups
      .map(
        (g) =>
          '<section class="reading"><h2>' +
          g +
          '</h2><div class="sourceslinks">' +
          [
            ...new Map(
              lessons
                .filter((l) => l.group === g)
                .flatMap((l) => l.sources)
                .map((s) => [s.url, s]),
            ).values(),
          ]
            .map(
              (s) =>
                '<a href="' +
                esc(s.url) +
                '" target="_blank" rel="noreferrer">' +
                esc(s.title) +
                "</a>",
            )
            .join("") +
          "</div></section>",
      )
      .join("") +
    '<section class="reading"><h2>Hardware terminology</h2><p>Manufacturers use MPU for several product names. Renesas uses it for a microprocessor unit. For any chip, check whether the operations, the model weights, or both have been fixed in silicon.</p><div class="sourceslinks"><a href="https://www.renesas.com/en/about/newsroom/renesas-develops-new-ai-accelerator-lightweight-ai-models-and-embedded-processor-technology-enable">AI acceleration in microprocessor units · Renesas</a></div></section><section class="reading"><h2>Media research</h2><div class="sourceslinks"><a href="https://arxiv.org/abs/2112.10752">Latent diffusion · Rombach et al.</a><a href="https://openai.com/index/video-generation-models-as-world-simulators/">Space-time patches and video diffusion · OpenAI</a><a href="https://arxiv.org/abs/2306.05284">Simple and Controllable Music Generation · Copet et al.</a></div></section>';
}
function render() {
  const epoch = ++serial;
  cleanup();
  cleanup = () => {};
  observers.splice(0).forEach((o) => o.disconnect());
  const [r = "", id, mode] = location.hash.replace(/^#\/?/, "").split("/");
  let nav =
    r === "lesson" || r === "track"
      ? "path"
      : r === "lab"
        ? "labs"
        : r || "home";
  document.querySelectorAll("[data-nav]").forEach((a) => {
    if (a.dataset.nav === nav) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  if (r === "path") pathPage();
  else if (r === "track" && Object.hasOwn(tracks, id)) trackPage(id);
  else if (r === "lesson" && lessons.some((l) => l.id === id))
    lessonPage(
      lessons.find((l) => l.id === id),
      Object.hasOwn(tracks, mode) ? mode : "",
    );
  else if (r === "labs") labsPage();
  else if (r === "lab" && labs.some((l) => l[0] === id))
    labPage(
      labs.find((l) => l[0] === id),
      mode === "live",
      epoch,
    );
  else if (r === "glossary") glossaryPage();
  else if (r === "progress") progressPage();
  else if (r === "sources") sourcesPage();
  else if (!r) home();
  else
    main.innerHTML =
      head("Page not found", "Use the learning path to find a lesson.") +
      cta("#/path", "Open learning path");
  document.title =
    (r && main.querySelector("h1")
      ? main.querySelector("h1").textContent + " · "
      : "") + "Learn How AI Works";
  main.classList.remove("reveal");
  void main.offsetWidth;
  main.classList.add("reveal");
  window.scrollTo({ top: 0, behavior: "instant" });
  if (epoch > 1) main.focus({ preventScroll: true });
}
document.querySelector("#skip").onclick = (e) => {
  e.preventDefault();
  main.focus();
};
window.addEventListener("hashchange", render);
meter();
render();

if (location.hostname.endsWith(".github.io")) {
  const owner = location.hostname.split(".")[0];
  const repo = location.pathname.split("/").filter(Boolean)[0];
  if (repo) {
    const link = document.getElementById("github-source");
    link.href =
      "https://github.com/" +
      encodeURIComponent(owner) +
      "/" +
      encodeURIComponent(repo);
    link.hidden = false;
  }
}
