import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';

const DOCS_DIR = join(import.meta.dirname, '..', 'docs');
const LOCALES_DIR = join(DOCS_DIR, 'locales');
const SOURCE_LOCALE = 'zh-TW';
const LOCALES = ['en-US', 'es-ES', 'fa-IR', 'ja-JP', 'pt-BR', 'ru-RU', 'tr-TR', 'zh-CN', 'zh-TW'];

// <0/> stands for a part of the screen, <0>text</0> for a link or a colored text.
const PLACEHOLDER = /\{\{[^{}]*\}\}|\{[^{}]*\}|<\/?\d+\/?>/g;

const FINAL_COLON = /[:：]\s*$/;

// Discord refuses the whole status when the text of a button is longer.
const DISCORD_BUTTON_TEXT_MAX_LENGTH = 32;

function getJsonFiles(dir) {
  return readdirSync(dir, { recursive: true })
    .filter((file) => file.endsWith('.json'))
    .map((file) => join(dir, file))
    .sort();
}

function getLocaleFiles(locale) {
  return readdirSync(join(LOCALES_DIR, locale))
    .filter((file) => file.endsWith('.json'))
    .sort();
}

function getJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function getLocaleJson(locale, file) {
  return getJson(join(LOCALES_DIR, locale, file));
}

function getEntries(value, path = []) {
  if (value === null || typeof value !== 'object') return [[JSON.stringify(path), value]];
  const children = Object.entries(value).flatMap(([key, child]) => getEntries(child, [...path, Array.isArray(value) ? Number(key) : key]));
  return [[JSON.stringify(path), value], ...children];
}

function getPlaceholders(text) {
  return (text.match(PLACEHOLDER) ?? []).sort();
}

function getDifferences(label, actual, expected) {
  const actualSet = new Set(actual);
  const expectedSet = new Set(expected);
  const missing = expected.filter((item) => !actualSet.has(item)).map((item) => `${label}: missing ${item}`);
  const extra = actual.filter((item) => !expectedSet.has(item)).map((item) => `${label}: extra ${item}`);
  return [...missing, ...extra];
}

test('every JSON file under docs/ parses', () => {
  const failures = [];

  for (const path of getJsonFiles(DOCS_DIR)) {
    try {
      getJson(path);
    } catch (error) {
      failures.push(`${relative(DOCS_DIR, path)}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  assert.deepEqual(failures, []);
});

test('docs/locales/ holds exactly the nine locale folders', () => {
  const folders = readdirSync(LOCALES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  assert.deepEqual(folders, LOCALES);
});

test('every locale has the same files as zh-TW', () => {
  const sourceFiles = getLocaleFiles(SOURCE_LOCALE);
  const failures = LOCALES.flatMap((locale) => getDifferences(locale, getLocaleFiles(locale), sourceFiles));
  assert.deepEqual(failures, []);
});

test('every locale file has the same key paths as zh-TW', () => {
  const failures = [];

  for (const file of getLocaleFiles(SOURCE_LOCALE)) {
    const sourcePaths = getEntries(getLocaleJson(SOURCE_LOCALE, file)).map(([path]) => path);

    for (const locale of LOCALES) {
      const paths = getEntries(getLocaleJson(locale, file)).map(([path]) => path);
      failures.push(...getDifferences(`${locale}/${file}`, paths, sourcePaths));
    }
  }

  assert.deepEqual(failures, []);
});

test('no string under docs/ is empty', () => {
  const failures = [];

  for (const path of getJsonFiles(DOCS_DIR)) {
    const file = relative(DOCS_DIR, path);
    if (file === 'staff.json') continue;

    for (const [key, value] of getEntries(getJson(path))) {
      if (value === '') failures.push(`${file} ${key}`);
    }
  }

  assert.deepEqual(failures, []);
});

test('every translation uses the same placeholders and tags as zh-TW, as many times', () => {
  const failures = [];

  for (const file of getLocaleFiles(SOURCE_LOCALE)) {
    const sourceTexts = new Map(getEntries(getLocaleJson(SOURCE_LOCALE, file)).filter(([, value]) => typeof value === 'string'));

    for (const locale of LOCALES) {
      for (const [key, value] of getEntries(getLocaleJson(locale, file))) {
        const sourceText = sourceTexts.get(key);
        if (typeof value !== 'string' || sourceText === undefined) continue;
        const expected = getPlaceholders(sourceText);
        const actual = getPlaceholders(value);

        if (JSON.stringify(actual) !== JSON.stringify(expected)) {
          failures.push(`${locale}/${file} ${key}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
        }
      }
    }
  }

  assert.deepEqual(failures, []);
});

test('every translation ends with a colon only where zh-TW does', () => {
  const failures = [];

  for (const file of getLocaleFiles(SOURCE_LOCALE)) {
    const sourceTexts = new Map(getEntries(getLocaleJson(SOURCE_LOCALE, file)).filter(([, value]) => typeof value === 'string'));

    for (const locale of LOCALES) {
      for (const [key, value] of getEntries(getLocaleJson(locale, file))) {
        const sourceText = sourceTexts.get(key);
        if (typeof value !== 'string' || sourceText === undefined) continue;
        const isExpected = FINAL_COLON.test(sourceText);

        if (FINAL_COLON.test(value) !== isExpected) {
          failures.push(`${locale}/${file} ${key}: ${isExpected ? 'missing' : 'extra'} colon at the end of ${JSON.stringify(value)}`);
        }
      }
    }
  }

  assert.deepEqual(failures, []);
});

test('every locale country.json translates exactly the countries in docs/country.json', () => {
  const countries = getJson(join(DOCS_DIR, 'country.json'));
  const failures = LOCALES.flatMap((locale) => getDifferences(`${locale}/country.json`, Object.keys(getLocaleJson(locale, 'country.json')), countries));
  assert.deepEqual(failures, []);
});

test('every locale has an invalid-country message in app.json', () => {
  const failures = LOCALES.filter((locale) => {
    const app = getLocaleJson(locale, 'app.json');
    return typeof app['invalid-country'] !== 'string' || app['invalid-country'].trim() === '';
  });

  assert.deepEqual(failures, []);
});

test('the text of the Discord button fits in every locale', () => {
  const failures = [];

  for (const locale of LOCALES) {
    const text = getLocaleJson(locale, 'rpc.json')['join-discord-server'];

    if (text.length > DISCORD_BUTTON_TEXT_MAX_LENGTH) {
      failures.push(`${locale}/rpc.json join-discord-server: ${text.length} characters, at most ${DISCORD_BUTTON_TEXT_MAX_LENGTH}: ${JSON.stringify(text)}`);
    }
  }

  assert.deepEqual(failures, []);
});
