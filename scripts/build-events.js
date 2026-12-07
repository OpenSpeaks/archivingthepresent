#!/usr/bin/env node
// Writes the event lists in docs/events/index.html and the home page
// from data/events.json. Run again after adding an event, or once an event is over.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const events = JSON.parse(readFileSync(join(root, "data/events.json"), "utf8"));
const today = new Date().toISOString().slice(0, 10);
const HOME_MAX = 3;

// "2027-05" counts as the whole month
const lastDay = (d) => (d.length === 7 ? d + "-31" : d);

const upcoming = events
  .filter((e) => lastDay(e.end) >= today)
  .sort((a, b) => a.start.localeCompare(b.start));
const past = events
  .filter((e) => lastDay(e.end) < today)
  .sort((a, b) => b.start.localeCompare(a.start));

const title = (e) => (e.url ? `<a href="${e.url}">${e.title}</a>` : e.title);

// "short" if given, else the first sentence of the summary cut at 30 words
function short(e) {
  if (e.short) return e.short;
  const text = e.summary.replace(/<[^>]+>/g, "");
  const words = text.split(/(?<=\.)\s/)[0].split(" ");
  return words.length > 30 ? words.slice(0, 30).join(" ") + "…" : words.join(" ");
}

const pageItem = (e) => `        <li>
          <h3>${title(e)}</h3>
          <p class="event-when">${e.when}</p>
          <p>${e.summary}</p>
        </li>`;

const homeItem = (e) => `        <li>
          <h4>${title(e)}</h4>
          <p>${e.when.replace(/<[^>]+>/g, "").replace(/\.$/, "")}. ${short(e)}</p>
        </li>`;

function list(items, render) {
  if (!items.length) return `      <p>None at the moment.</p>`;
  return `      <ul class="event-list">\n${items.map(render).join("\n")}\n      </ul>`;
}

function fill(file, html) {
  const path = join(root, "docs", file);
  const page = readFileSync(path, "utf8");
  const re = /<!-- events -->[\s\S]*?<!-- \/events -->/;
  if (!re.test(page)) throw new Error(`no <!-- events --> markers in ${file}`);
  writeFileSync(path, page.replace(re, () => `<!-- events -->\n${html}
      <!-- /events -->`));
}

fill("events/index.html", `      <h2 class="group-label" id="upcoming">Upcoming</h2>
${list(upcoming, pageItem)}

      <h2 class="group-label" id="past">Past</h2>
${list(past, pageItem)}`);

fill("index.html", `      <h3 class="group-label">Upcoming events</h3>
${list(upcoming.slice(0, HOME_MAX), homeItem).replace("event-list", "funders")}
      <p class="book-lead"><a href="/events/">All events</a></p>`);

console.log(`${upcoming.length} upcoming, ${past.length} past`);
