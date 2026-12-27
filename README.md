# Notion2Obsidian — Zero-Upload Notion Export to Obsidian Vault Migrator

Validated from live Reddit `paid_proof` demand (`sig-014`, `r/Notion/1y8hl6p`): users hitting Notion's 5,000-block limit & $200/yr paywall need a 100% local, zero-upload way to rescue their notes into Obsidian.

## Features
- **UUID Suffix Stripper:** Removes Notion's 32-hex UUIDs from filenames & nested folders.
- **Obsidian `[[wikilink]]` Repair:** Rewrites internal Notion `.md` links (preserving anchors & aliases) while keeping external `https://` links untouched.
- **Notion CSV -> YAML Frontmatter:** Converts Notion database CSV exports into clean Obsidian Dataview-ready Markdown notes.

## Local Tests (Node.js 22, Zero Dependencies)
```bash
node --test tests/migrator.test.mjs
```
