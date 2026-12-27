import test from "node:test";
import assert from "node:assert/strict";
import { stripNotionUuid, rewriteNotionLinks, csvToObsidianNotes } from "../src/migrator.mjs";

test("stripNotionUuid removes 32-hex Notion UUIDs from files and nested folders", () => {
  assert.equal(
    stripNotionUuid("Workspaces 0123456789abcdef0123456789abcdef/Roadmap a1b2c3d4e5f60718293a4b5c6d7e8f90.md"),
    "Workspaces/Roadmap.md"
  );
  assert.equal(stripNotionUuid("Normal Note.md"), "Normal Note.md");
});

test("rewriteNotionLinks converts internal Notion .md links to Obsidian wikilinks and preserves external URLs", () => {
  const input = [
    "See [Q3 Plan](Q3%20Plan%200123456789abcdef0123456789abcdef.md) and [my notes](Sub/Spec%20a1b2c3d4e5f60718293a4b5c6d7e8f90.md#goals).",
    "External: [Obsidian](https://obsidian.md)",
  ].join("\n");
  const out = rewriteNotionLinks(input);
  assert.match(out, /\[\[Q3 Plan\]\]/);
  assert.match(out, /\[\[Spec#goals\|my notes\]\]/);
  assert.match(out, /\[Obsidian\]\(https:\/\/obsidian\.md\)/);
});

test("rewriteNotionLinks strips 32-hex UUIDs from local image embeds while preserving remote image URLs", () => {
  const input = [
    "Local: ![Diagram](assets/arch%200123456789abcdef0123456789abcdef.png)",
    "Remote: ![Logo](https://obsidian.md/images/logo.png)",
  ].join("\n");
  const out = rewriteNotionLinks(input);
  assert.equal(
    out,
    "Local: ![Diagram](assets/arch.png)\nRemote: ![Logo](https://obsidian.md/images/logo.png)"
  );
});

test("csvToObsidianNotes converts Notion database CSV with quoted commas into YAML frontmatter notes", () => {
  const csv = `Name,Status,Tags\n"Launch, v1",In Progress,"saas, launch"\n"Bug Fix 0123456789abcdef0123456789abcdef",Done,ops`;
  const notes = csvToObsidianNotes(csv);
  assert.equal(notes.length, 2);
  assert.equal(notes[0].filename, "Launch, v1.md");
  assert.match(notes[0].content, /^---\nname: "Launch, v1"\nstatus: In Progress\ntags: "saas, launch"\n---/);
  assert.equal(notes[1].title, "Bug Fix");
  assert.equal(notes[1].filename, "Bug Fix.md");
});

test("csvToObsidianNotes handles empty or header-only CSV safely", () => {
  assert.deepEqual(csvToObsidianNotes(""), []);
  assert.deepEqual(csvToObsidianNotes("Name,Status\n"), []);
});
