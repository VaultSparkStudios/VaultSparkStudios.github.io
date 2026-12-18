/**
 * Styles that travel inside Desk pages.
 *
 * The automated Desk release keeps the deployed stylesheet and ships only the
 * pages, so a layout that a story depends on is inlined with the story.
 */
import fs from 'node:fs';

const sheet = (name) => fs.readFileSync(new URL(`../styles/${name}`, import.meta.url), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '').trim();

export const REPORT_CSS = sheet('desk-report.css');
export const ARCHIVE_CSS = sheet('desk-archive.css');
