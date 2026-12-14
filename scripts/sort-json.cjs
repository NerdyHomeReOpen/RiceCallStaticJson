const fs = require('fs');
const path = require('path');
const { isDeepStrictEqual } = require('util');
const DEFAULT_DIR = path.resolve(__dirname, '..', 'docs', 'locales');

function splitTopLevelMembers(text) {
  const members = [];
  let depth = 0;
  let isInString = false;
  let isEscaped = false;
  let start = 0;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (isInString) {
      if (isEscaped) {
        isEscaped = false;
      } else if (char === '\\') {
        isEscaped = true;
      } else if (char === '"') {
        isInString = false;
      }

      continue;
    }

    if (char === '"') {
      isInString = true;
    } else if (char === '{' || char === '[') {
      depth++;

      if (depth === 1) {
        start = i + 1;
      }
    } else if (char === '}' || char === ']') {
      depth--;

      if (depth === 0) {
        members.push(text.slice(start, i));
        break;
      }
    } else if (char === ',' && depth === 1) {
      members.push(text.slice(start, i));
      start = i + 1;
    }
  }

  return members.map((member) => member.trim()).filter((member) => member !== '');
}

function sortJsonFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) {
      console.error(`Error: File ${filePath} does not exist`);
      return false;
    }

    if (!filePath.endsWith('.json')) {
      console.error(`Error: ${filePath} is not a JSON file`);
      return false;
    }

    const originalContent = fs.readFileSync(filePath, 'utf8');
    const jsonData = JSON.parse(originalContent);

    if (Array.isArray(jsonData)) {
      console.log(`Skip ${filePath} (array root)`);
      return true;
    }

    if (jsonData === null || typeof jsonData !== 'object') {
      console.log(`Skip ${filePath} (not an object)`);
      return true;
    }

    const members = splitTopLevelMembers(originalContent).map((text) => ({ key: Object.keys(JSON.parse(`{${text}}`))[0], text }));

    if (members.length === 0) {
      console.log(`Skip ${filePath} (empty object)`);
      return true;
    }

    const sortedMembers = [...members].sort((a, b) => (a.key < b.key ? -1 : Number(a.key > b.key)));

    // Values are copied as written so a sort never reformats them, e.g. the one-line arrays prettier keeps.
    const sortedContent = `{\n  ${sortedMembers.map((member) => member.text).join(',\n  ')}\n}\n`;

    if (sortedContent === originalContent) {
      console.log(`${filePath} already sorted`);
      return true;
    }

    const sortedData = JSON.parse(sortedContent);
    const isContentKept = isDeepStrictEqual(sortedData, jsonData);
    const isOrderSorted = isDeepStrictEqual(Object.keys(sortedData), Object.keys(jsonData).sort());

    if (!isContentKept || !isOrderSorted) {
      console.error(`Error: sorting ${filePath} would change its content or leave it unsorted; file not written`);
      return false;
    }

    fs.writeFileSync(filePath, sortedContent, 'utf8');
    console.log(`${filePath} sorted (${members.length} keys)`);
    return true;
  } catch (error) {
    console.error(`Error processing ${filePath}: ${error.message}`);
    return false;
  }
}

function findJsonFiles(dir) {
  const results = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name.startsWith('.')) {
        continue;
      }

      results.push(...findJsonFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      results.push(fullPath);
    }
  }

  return results;
}

function main() {
  const args = process.argv.slice(2);

  if (args.length > 0 && (args[0] === '-h' || args[0] === '--help')) {
    console.log('JSON file sorting tool');
    console.log('\nUsage:');
    console.log('  node sort-json.cjs [directory]');
    console.log('\nExample:');
    console.log('  node sort-json.cjs');
    console.log('  node sort-json.cjs docs/locales');
    console.log('\nFeatures:');
    console.log('  - Recursively find and sort all JSON files under the given directory');
    console.log('  - Default to <repo>/docs/locales when none provided, wherever it is run from');
    console.log('  - Skip files whose root is a JSON array');
    console.log('  - Sort top-level object keys alphabetically; values and nested objects keep their original text');
    return;
  }

  const targetDir = args[0] ? (path.isAbsolute(args[0]) ? args[0] : path.resolve(args[0])) : DEFAULT_DIR;

  if (!fs.existsSync(targetDir)) {
    console.error(`Error: Directory ${targetDir} does not exist`);
    process.exit(1);
  }

  const stat = fs.statSync(targetDir);

  if (!stat.isDirectory()) {
    console.error(`Error: ${targetDir} is not a directory`);
    process.exit(1);
  }

  console.log(`Target directory: ${targetDir}`);
  const jsonFiles = findJsonFiles(targetDir);

  if (jsonFiles.length === 0) {
    console.log('No JSON files found.');
    return;
  }

  console.log(`Found ${jsonFiles.length} JSON file(s)\n`);
  let successCount = 0;
  let failCount = 0;

  for (const file of jsonFiles) {
    const ok = sortJsonFile(file);

    if (ok) {
      successCount++;
    } else {
      failCount++;
    }
  }

  console.log(`\nDone! Success: ${successCount}, Failed: ${failCount}`);

  if (failCount > 0) {
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { sortJsonFile, findJsonFiles };
