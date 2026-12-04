/**
 * Minimal imitation of Gmail's thread list DOM (class names and nesting taken
 * from the real Gmail web UI, Dec 2026) in the layouts and densities Gmail
 * offers. Served by Playwright in place of https://mail.google.com/.
 */

export const SENDERS = [
  // Fictional senders on reserved .example domains (RFC 2606) and generic
  // free-mail providers. Logos are served by the fake favicon route.
  { name: "Acme Bank", email: "news@acme.example", subject: "Your monthly statement is ready" },
  { name: "Globex Team", email: "no-reply@mail.globex.example", subject: "Welcome to Globex" },
  { name: "Initech Energy", email: "billing@initech.example", subject: "Invoice due soon" },
  { name: "Jane Doe", email: "jane.doe@gmail.com", subject: "Re: lunch on Friday" },
  { name: "Тест Тестович", email: "test.user@outlook.com", subject: "Тестовое письмо" },
  { name: "No Logo Ltd", email: "hello@nologo.example", subject: "No logo for this one" },
  { name: "", email: "42@noname.example", subject: "Sender without a name" },
  { name: "Umbrella Notifications", email: "alerts@umbrella.example", subject: "New sign-in detected" },
];

function senderCell(s) {
  const span = `<span class="bA4"><span class="yP zF" email="${s.email}" name="${s.name}">${s.name || s.email}</span></span>`;
  return `<td class="yX xY" role="gridcell"><div class="afn">${span}<span>, </span><span>${s.subject}</span></div><div class="yW">${span}</div></td>`;
}

function rowHtml(s, i, layout) {
  const unread = i % 3 === 0 ? " zE" : " yO";
  const subject = `<td class="xY a4W" role="gridcell"><div class="xS"><div class="xT"><div class="y6"><span class="bog"><span>${s.subject}</span></span></div><span class="y2"> - snippet text for ${s.name || s.email}…</span></div></div></td>`;
  const date = `<td class="xW xY" role="gridcell"><span>Dec ${3 - (i % 3)}</span></td>`;
  const lead = `<td class="PF xY"></td><td class="oZ-x3 xY" role="gridcell"><div class="oZ-jc" role="checkbox"></div></td><td class="apU xY"><span class="aXw" role="button">☆</span></td><td class="WA xY"><div class="pG" role="switch"></div></td>`;
  if (layout === "vertical") {
    return `<tr class="zA${unread} aqw" role="row">${lead}${senderCell(s)}${date}${subject}</tr>`;
  }
  return `<tr class="zA${unread}" role="row">${lead}${senderCell(s)}${subject}${date}</tr>`;
}

const BASE_CSS = `
  body { margin: 0; font: 14px Roboto, Arial, sans-serif; background: var(--bg); color: var(--fg); }
  .shell { display: flex; height: 100vh; }
  nav { width: 220px; flex: none; padding: 16px; box-sizing: border-box; }
  [role=main] { flex: 1; overflow: auto; }
  table.F { width: 100%; border-collapse: collapse; table-layout: fixed; }
  tr.zA { height: var(--row-h); border-bottom: 1px solid var(--line); }
  tr.zE { font-weight: 700; }
  td.xY { vertical-align: middle; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding: 0 4px; }
  td.PF { width: 0; } td.oZ-x3, td.apU, td.WA { width: 24px; }
  td.yX { width: 200px; }
  td.xW { width: 60px; text-align: right; }
  .afn { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .yW { display: inline-block; vertical-align: middle; overflow: hidden; text-overflow: ellipsis; max-width: 170px; }
  .y2 { color: var(--muted); }
  .preview { border-left: 1px solid var(--line); flex: 1; }
`;

/* Vertical split: Gmail switches each row to a 3-line flex layout. */
const VERTICAL_CSS = `
  .split { display: flex; flex: 1; }
  .split [role=main] { flex: 0 0 380px; }
  tr.zA.aqw { display: flex; flex-wrap: wrap; height: auto; padding: 6px 8px; }
  tr.aqw td.yX { display: flex; align-items: center; flex: 1 1 auto; width: auto; }
  tr.aqw td.xW { flex: 0 0 60px; }
  tr.aqw td.a4W { flex: 1 0 100%; white-space: normal; }
  tr.aqw td.a4W .xT { display: flex; flex-direction: column; }
`;

const HORIZONTAL_CSS = `
  .split { display: flex; flex-direction: column; flex: 1; }
  .split [role=main] { flex: 0 0 50%; }
  .preview { border-left: none; border-top: 1px solid var(--line); }
`;

const DENSITY = { default: 40, comfortable: 48, compact: 32 };

const THEMES = {
  light: "--bg:#fff;--fg:#202124;--muted:#5f6368;--line:#eceff1;",
  dark: "--bg:#202124;--fg:#e8eaed;--muted:#9aa0a6;--line:#3c4043;",
};

export function gmailPage({ layout = "nosplit", density = "default", theme = "light", senders = SENDERS } = {}) {
  const rows = senders.map((s, i) => rowHtml(s, i, layout)).join("");
  const list = `<div role="main"><div class="ae4"><div class="Cp"><div><table class="F cf zt" role="grid"><tbody>${rows}</tbody></table></div></div></div></div>`;
  const body =
    layout === "nosplit"
      ? list
      : `<div class="split">${list}<div class="preview">Reading pane</div></div>`;
  const extra = layout === "vertical" ? VERTICAL_CSS : layout === "horizontal" ? HORIZONTAL_CSS : "";
  return `<!doctype html><html><head><meta charset="utf-8"><title>Inbox - Gmail</title>
<style>:root{${THEMES[theme]}--row-h:${DENSITY[density]}px}${BASE_CSS}${extra}</style></head>
<body><div class="shell"><nav>Inbox<br>Starred<br>Sent</nav>${body}</div></body></html>`;
}

export function rowFor(sender, i = 0, layout = "nosplit") {
  return rowHtml(sender, i, layout);
}
