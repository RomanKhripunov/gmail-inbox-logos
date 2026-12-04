// A faithful-looking (but entirely fictional) Gmail inbox used only to render
// the Chrome Web Store screenshots. Geometry follows the real Gmail web UI
// (Dec 2026): 256px navigation, 64px header, 48px toolbar, and in the thread
// list a 3+43px checkbox column, 30px star and importance columns and a 200px
// sender column; with the reading pane on the right each row has three lines
// (sender + date / subject / snippet) indented under the importance marker.
// Row markup keeps Gmail's class names so the real content script decorates it.
// No Google logos are drawn.

const ICON = {
  menu: "M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z",
  search:
    "M15.5 14h-.79l-.28-.27A6.47 6.47 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z",
  tune: "M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z",
  pencil:
    "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z",
  inbox:
    "M19 3H4.99C3.88 3 3 3.9 3 5v14c0 1.1.88 2 1.99 2H19c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 12h-4c0 1.66-1.35 3-3 3s-3-1.34-3-3H4.99V5H19v10z",
  star:
    "M22 9.24l-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28L12 15.4z",
  clock:
    "M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z",
  send: "M2.01 21L23 12 2.01 3 2 10l15 2-15 2z",
  draft:
    "M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zM6 20V4h7v5h5v11H6z",
  more: "M16.59 8.59L12 13.17 7.41 8.59 6 10l6 6 6-6z",
  refresh:
    "M17.65 6.35A7.96 7.96 0 0012 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0112 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z",
  dots:
    "M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z",
  important:
    "M15 19H3l4.5-7L3 5h12c.65 0 1.26.31 1.63.84L21 12l-4.37 6.16c-.37.52-.98.84-1.63.84zm-8.5-2H15l3.5-5L15 7H6.5l3.5 5-3.5 5z",
  label:
    "M17.63 5.84C17.27 5.33 16.67 5 16 5L5 5.01C3.9 5.01 3 5.9 3 7v10c0 1.1.9 1.99 2 1.99L16 19c.67 0 1.27-.33 1.63-.84L22 12l-4.37-6.16z",
  left: "M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z",
  right: "M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z",
  help:
    "M11 18h2v-2h-2v2zm1-16C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-2.21 0-4 1.79-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5 0-2.21-1.79-4-4-4z",
  gear:
    "M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.49.49 0 00-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 00-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.48.48 0 00-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z",
  reply: "M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z",
  back: "M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z",
  archive:
    "M20.54 5.23l-1.39-1.68C18.88 3.21 18.47 3 18 3H6c-.47 0-.88.21-1.16.55L3.46 5.23C3.17 5.57 3 6.02 3 6.5V19c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6.5c0-.48-.17-.93-.46-1.27zM12 17.5L6.5 12H10v-2h4v2h3.5L12 17.5zM5.12 5l.81-1h12l.94 1H5.12z",
  trash: "M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z",
};

const svg = (name, size = 20, extra = "", cls = "") =>
  `<svg class="ic${cls ? " " + cls : ""}" width="${size}" height="${size}" viewBox="0 0 24 24" ${extra}><path d="${ICON[name]}"/></svg>`;
const checkbox = `<span class="cb"></span>`;

const THEMES = {
  light: {
    page: "#f6f8fc", panel: "#ffffff", fg: "#1f1f1f", muted: "#5e5e5e", icon: "#444746",
    search: "#e9eef6", compose: "#c2e7ff", composeFg: "#001d35", navActive: "#d3e3fd",
    read: "#f2f6fc", unread: "#ffffff", selected: "#c2dbff", line: "rgba(100,121,143,.12)", accent: "#0b57d0",
  },
  dark: {
    page: "#1b1b1b", panel: "#262626", fg: "#e3e3e3", muted: "#a0a0a0", icon: "#c4c7c5",
    search: "#333537", compose: "#004a77", composeFg: "#c2e7ff", navActive: "#004a77",
    read: "#262626", unread: "#303030", selected: "#004a77", line: "rgba(255,255,255,.08)", accent: "#a8c7fa",
  },
};

function navHtml() {
  const items = [
    ["inbox", "Inbox", "1,248", true],
    ["star", "Starred"],
    ["clock", "Snoozed"],
    ["send", "Sent"],
    ["draft", "Drafts", "3"],
    ["more", "More"],
  ];
  const labels = ["Family", "Receipts", "Travel", "Work"];
  return `<nav>
    <div class="compose">${svg("pencil", 24)}<span>Compose</span></div>
    ${items
      .map(
        ([ic, text, count, active]) =>
          `<div class="nav-item${active ? " active" : ""}">${svg(ic)}<span>${text}</span>${count ? `<b>${count}</b>` : ""}</div>`
      )
      .join("")}
    <div class="labels-h"><span>Labels</span><span class="plus">+</span></div>
    ${labels.map((l) => `<div class="nav-item">${svg("label")}<span>${l}</span></div>`).join("")}
  </nav>`;
}

function headerHtml() {
  return `<header>
    <div class="brand">${svg("menu", 24)}<span class="product">Mail</span></div>
    <div class="search">${svg("search", 24)}<span>Search mail</span>${svg("tune", 24, 'style="margin-left:auto"')}</div>
    <div class="hdr-right">${svg("help", 24)}${svg("gear", 24)}<span class="me">A</span></div>
  </header>`;
}

function toolbarHtml(compact) {
  return `<div class="toolbar">
    <div class="tb-left">${checkbox}${svg("more", 18)}<span class="gap"></span>${svg("refresh")}<span class="gap"></span>${svg("dots")}</div>
    <div class="tb-right"><span>${compact ? "1–50 of 2,315" : "1–50 of 2,315"}</span>${svg("left")}${svg("right")}</div>
  </div>`;
}

function senderSpan(s) {
  return `<span class="bA4"><span class="yP zF" email="${s.email}" name="${s.name}">${s.name}</span></span>`;
}

function rowHtml(s, i, layout, selected) {
  const cls = `zA ${s.unread ? "zE" : "yO"}${layout === "vertical" ? " aqw" : ""}${selected ? " x7" : ""}`;
  const sender = `<td class="yX xY" role="gridcell"><div class="afn">${senderSpan(s)}</div><div class="yW">${senderSpan(s)}</div></td>`;
  const subject = `<td class="xY a4W" role="gridcell"><div class="xS"><div class="xT"><div class="y6"><span class="bog"><span>${s.subject}</span></span></div><span class="y2">${layout === "vertical" ? "" : '<span class="dash"> - </span>'}${s.snippet}</span></div></div></td>`;
  const date = `<td class="xW xY" role="gridcell"><span>${s.date}</span></td>`;
  const lead = `<td class="PF xY"></td><td class="oZ-x3 xY" role="gridcell">${checkbox}</td>`;
  const star = `<td class="apU xY">${svg("star")}</td>`;
  const imp = `<td class="WA xY">${svg("important", 20, "", `imp${s.important ? " on" : ""}`)}</td>`;
  if (layout === "vertical") return `<tr class="${cls}" role="row">${lead}${imp}${sender}${date}${subject}${star}</tr>`;
  return `<tr class="${cls}" role="row">${lead}${star}${imp}${sender}${subject}${date}</tr>`;
}

function readingPane(s) {
  const body = s.body
    .map((p) => `<p>${p}</p>`)
    .join("");
  return `<section class="pane">
    <div class="pane-tb">${svg("back")}${svg("archive")}${svg("trash")}${svg("dots")}</div>
    <h1>${s.subject}<span class="chip">Inbox</span></h1>
    <div class="msg-head">
      <span class="msg-av" style="background:${s.paneColor || "#1a73e8"}">${s.name[0]}</span>
      <div><b>${s.name}</b> <span class="addr">&lt;${s.email}&gt;</span><div class="to">to me ${svg("more", 16)}</div></div>
      <span class="msg-date">${s.date}</span>${svg("reply")}${svg("dots")}
    </div>
    <div class="msg-body">${body}</div>
  </section>`;
}

function css(t, layout) {
  return `
  * { box-sizing: border-box; }
  body { margin: 0; height: 100vh; overflow: hidden; background: ${t.page}; color: ${t.fg};
         font: 14px/20px "Google Sans", Roboto, "Helvetica Neue", Arial, sans-serif; -webkit-font-smoothing: antialiased; }
  .ic { fill: ${t.icon}; flex: none; }
  header { height: 64px; display: flex; align-items: center; padding: 8px 16px 8px 0; }
  .brand { width: 256px; display: flex; align-items: center; gap: 22px; padding-left: 20px; }
  .product { font-size: 22px; color: ${t.muted}; letter-spacing: .2px; }
  .search { width: 720px; height: 48px; border-radius: 24px; background: ${t.search}; display: flex; align-items: center;
            gap: 14px; padding: 0 16px; color: ${t.muted}; font-size: 16px; }
  .hdr-right { margin-left: auto; display: flex; align-items: center; gap: 22px; }
  .me { width: 32px; height: 32px; border-radius: 50%; background: #7b1fa2; color: #fff; display: grid; place-items: center; font-size: 15px; }
  .shell { display: flex; height: calc(100vh - 64px); }
  nav { width: 256px; flex: none; padding-right: 16px; }
  .compose { margin: 8px 0 16px 8px; width: 140px; height: 56px; border-radius: 16px; background: ${t.compose}; color: ${t.composeFg};
             display: flex; align-items: center; gap: 12px; padding: 0 20px 0 18px; font-weight: 500; }
  .compose .ic { fill: ${t.composeFg}; }
  .nav-item { height: 32px; display: flex; align-items: center; gap: 18px; padding: 0 12px 0 26px; border-radius: 0 16px 16px 0; color: ${t.fg}; }
  .nav-item.active { background: ${t.navActive}; font-weight: 700; }
  .nav-item b { margin-left: auto; font-size: 12px; }
  .labels-h { display: flex; justify-content: space-between; padding: 16px 16px 6px 26px; font-size: 16px; }
  .plus { font-size: 22px; color: ${t.icon}; }
  .main-panel { flex: 1; margin: 0 16px 16px 0; background: ${t.panel}; border-radius: 16px; display: flex; overflow: hidden; }
  .list { display: flex; flex-direction: column; ${layout === "vertical" ? "width: 440px; flex: none;" : "flex: 1;"} min-width: 0; }
  .toolbar { height: 48px; flex: none; display: flex; align-items: center; justify-content: space-between; padding: 0 16px; color: ${t.muted}; font-size: 12px; }
  .tb-left, .tb-right { display: flex; align-items: center; gap: 4px; }
  .tb-right { gap: 16px; }
  .gap { width: 16px; }
  .cb { width: 18px; height: 18px; border: 2px solid ${t.icon}; border-radius: 2px; opacity: .55; display: inline-block; flex: none; }
  [role=main] { flex: 1; overflow: hidden; }
  table.F { width: 100%; border-collapse: collapse; table-layout: fixed; }
  tr.zA { box-shadow: inset 0 -1px 0 0 ${t.line}; background: ${t.read}; }
  tr.zA.zE { background: ${t.unread}; font-weight: 700; }
  tr.zA.x7 { background: ${t.selected}; }
  td.xY { padding: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; vertical-align: middle; }
  td.yX, td.oZ-x3, td.apU, td.WA, td.xW { display: flex; align-items: center; }
  .afn { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .yW { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .y2 { color: ${t.muted}; font-weight: 400; }
  .dash { color: ${t.muted}; }
  .imp { opacity: .45; }
  .imp.on { fill: #f2a600; opacity: 1; }
  td.apU .ic { opacity: .55; }
  td.xW { justify-content: flex-end; font-size: 12px; color: ${t.muted}; }
  tr.zE td.xW { color: ${t.fg}; font-weight: 700; }

  /* No split: one line per conversation (default density, 40px). */
  tr.zA:not(.aqw) { height: 40px; display: table-row; }
  tr.zA:not(.aqw) td.xY { display: table-cell; }
  tr.zA:not(.aqw) td.PF { width: 3px; }
  tr.zA:not(.aqw) td.oZ-x3 { width: 43px; padding: 0 10px 0 13px; }
  tr.zA:not(.aqw) td.apU, tr.zA:not(.aqw) td.WA { width: 30px; padding-right: 10px; }
  tr.zA:not(.aqw) td.yX { width: 200px; padding-right: 32px; }
  tr.zA:not(.aqw) td.yX > * { vertical-align: middle; }
  tr.zA:not(.aqw) .yW { display: inline-block; max-width: 140px; vertical-align: middle; }
  tr.zA:not(.aqw) td.xW { width: 88px; padding-right: 16px; text-align: right; }
  tr.zA:not(.aqw) .xT, tr.zA:not(.aqw) .y6 { display: inline; }
  tr.zA:not(.aqw) td.a4W { padding-right: 10px; }
  tr.zA:not(.aqw) .xS { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  /* Reading pane on the right: three lines per row (68px). */
  tr.zA.aqw { display: grid; grid-template-columns: 3px 43px 30px minmax(0,1fr) auto; grid-template-rows: 20px 20px 20px;
              padding: 4px 0; height: 68px; }
  tr.aqw td.PF { grid-row: 1 / 4; }
  tr.aqw td.oZ-x3 { grid-column: 2; grid-row: 1; padding: 0 10px 0 13px; }
  tr.aqw td.WA { grid-column: 3; grid-row: 1; }
  tr.aqw td.yX { grid-column: 4; grid-row: 1; padding-right: 8px; }
  tr.aqw td.xW { grid-column: 5; grid-row: 1; padding-right: 16px; }
  tr.aqw td.a4W { grid-column: 3 / 5; grid-row: 2 / 4; }
  tr.aqw td.a4W .xT { display: flex; flex-direction: column; }
  tr.aqw td.a4W .y6, tr.aqw td.a4W .y2 { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  tr.aqw td.apU { grid-column: 5; grid-row: 2 / 4; justify-content: flex-end; padding-right: 16px; }

  .pane { flex: 1; border-left: 1px solid ${t.line}; padding: 0 24px; overflow: hidden; }
  .pane-tb { height: 48px; display: flex; align-items: center; gap: 24px; }
  .pane h1 { font-size: 22px; line-height: 28px; font-weight: 400; margin: 16px 0 20px 48px; display: flex; align-items: center; gap: 12px; }
  .chip { font-size: 12px; line-height: 18px; padding: 0 6px; border-radius: 4px; background: ${t.search}; color: ${t.muted}; }
  .msg-head { display: flex; align-items: flex-start; gap: 12px; }
  .msg-av { width: 40px; height: 40px; border-radius: 50%; color: #fff; display: grid; place-items: center; font-size: 18px; flex: none; }
  .msg-head .addr { color: ${t.muted}; font-size: 12px; }
  .msg-head .to { color: ${t.muted}; font-size: 12px; display: flex; align-items: center; }
  .msg-date { margin-left: auto; color: ${t.muted}; font-size: 12px; margin-right: 8px; }
  .msg-body { margin: 20px 0 0 52px; max-width: 560px; color: ${t.fg}; }
  .msg-body p { margin: 0 0 14px; }
  `;
}

export function storePage({ layout = "nosplit", theme = "light", senders, selected = -1 }) {
  const t = THEMES[theme];
  const rows = senders.map((s, i) => rowHtml(s, i, layout, i === selected)).join("");
  const list = `<div class="list">${toolbarHtml()}<div role="main"><table class="F cf zt" role="grid"><tbody>${rows}</tbody></table></div></div>`;
  const pane = layout === "vertical" && selected >= 0 ? readingPane(senders[selected]) : "";
  return `<!doctype html><html><head><meta charset="utf-8"><title>Inbox</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=block">
<style>${css(t, layout)}</style></head>
<body>${headerHtml()}<div class="shell">${navHtml()}<div class="main-panel">${list}${pane}</div></div></body></html>`;
}
