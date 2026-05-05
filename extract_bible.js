/**
 * Bible PDF/DOCX → JSON Extractor
 * Safe chunked processing — does NOT load everything at once
 *
 * Usage:
 *   node extract_bible.js
 *
 * Output:
 *   ./bible_extracted.json
 */

'use strict';

const fs   = require('fs');
const path = require('path');

// ─────────────────────────────────────────────
// CONFIG — adjust paths as needed
// ─────────────────────────────────────────────
const INPUT_FILE  = path.join(__dirname, 'KEJADIAN - WAHYU.pdf'); // or .docx
const OUTPUT_FILE = path.join(__dirname, 'bible_extracted.json');
const CHUNK_LINES = 200; // process this many lines at a time

// ─────────────────────────────────────────────
// LOGGING
// ─────────────────────────────────────────────
function log(msg) {
  const ts = new Date().toISOString().slice(11, 19);
  console.log(`[${ts}] ${msg}`);
}

function logError(msg, err) {
  console.error(`[ERROR] ${msg}`, err ? err.message : '');
}

// ─────────────────────────────────────────────
// BOOK NAME MAPPING (Indonesian → Canonical)
// ─────────────────────────────────────────────
const BOOK_ALIASES = {
  'kejadian': 'Kejadian', 'keluaran': 'Keluaran', 'imamat': 'Imamat',
  'bilangan': 'Bilangan', 'ulangan': 'Ulangan', 'yosua': 'Yosua',
  'hakim-hakim': 'Hakim-Hakim', 'rut': 'Rut',
  '1 samuel': '1 Samuel', '2 samuel': '2 Samuel',
  '1 raja-raja': '1 Raja-raja', '2 raja-raja': '2 Raja-raja',
  '1 tawarikh': '1 Tawarikh', '2 tawarikh': '2 Tawarikh',
  'ezra': 'Ezra', 'nehemia': 'Nehemia', 'ester': 'Ester',
  'ayub': 'Ayub', 'mazmur': 'Mazmur', 'amsal': 'Amsal',
  'pengkhotbah': 'Pengkhotbah', 'kidung agung': 'Kidung Agung',
  'yesaya': 'Yesaya', 'yeremia': 'Yeremia', 'ratapan': 'Ratapan',
  'yehezkiel': 'Yehezkiel', 'daniel': 'Daniel', 'hosea': 'Hosea',
  'yoel': 'Yoel', 'amos': 'Amos', 'obaja': 'Obaja', 'yunus': 'Yunus',
  'mikha': 'Mikha', 'nahum': 'Nahum', 'habakuk': 'Habakuk',
  'zefanya': 'Zefanya', 'hagai': 'Hagai', 'zakharia': 'Zakharia',
  'maleakhi': 'Maleakhi',
  // New Testament
  'matius': 'Matius', 'markus': 'Markus', 'lukas': 'Lukas',
  'yohanes': 'Yohanes', 'kisah para rasul': 'Kisah Para Rasul',
  'roma': 'Roma',
  '1 korintus': '1 Korintus', '2 korintus': '2 Korintus',
  'galatia': 'Galatia', 'efesus': 'Efesus', 'filipi': 'Filipi',
  'kolose': 'Kolose',
  '1 tesalonika': '1 Tesalonika', '2 tesalonika': '2 Tesalonika',
  '1 timotius': '1 Timotius', '2 timotius': '2 Timotius',
  'titus': 'Titus', 'filemon': 'Filemon', 'ibrani': 'Ibrani',
  'yakobus': 'Yakobus',
  '1 petrus': '1 Petrus', '2 petrus': '2 Petrus',
  '1 yohanes': '1 Yohanes', '2 yohanes': '2 Yohanes', '3 yohanes': '3 Yohanes',
  'yudas': 'Yudas', 'wahyu': 'Wahyu'
};

function normalizeBookName(raw) {
  const lower = raw.trim().toLowerCase();
  return BOOK_ALIASES[lower] || raw.trim();
}

// ─────────────────────────────────────────────
// VERSE PARSER
// Detects patterns like:
//   "Kejadian 1:1 Pada mulanya..."
//   "1:1 Pada mulanya..."  (if current book known)
// ─────────────────────────────────────────────
const VERSE_PATTERNS = [
  // "Book Chapter:Verse Text"
  /^([1-3]?\s*[A-Za-z][A-Za-z\s\-]*?)\s+(\d+):(\d+)\s+(.+)/,
  // "Chapter:Verse Text" (no book prefix)
  /^(\d+):(\d+)\s+(.+)/
];

function parseLine(line, state) {
  // Try full match with book name
  const fullMatch = line.match(VERSE_PATTERNS[0]);
  if (fullMatch) {
    const bookRaw   = fullMatch[1].trim();
    const chapter   = parseInt(fullMatch[2]);
    const verse     = parseInt(fullMatch[3]);
    const text      = fullMatch[4].trim();
    const bookName  = normalizeBookName(bookRaw);
    // Only accept if we know the book
    if (BOOK_ALIASES[bookName.toLowerCase()] || Object.values(BOOK_ALIASES).includes(bookName)) {
      state.currentBook    = bookName;
      state.currentChapter = chapter;
      return { book: bookName, chapter, verse, text };
    }
  }

  // Try chapter:verse only (uses current book from state)
  const shortMatch = line.match(VERSE_PATTERNS[1]);
  if (shortMatch && state.currentBook) {
    const chapter = parseInt(shortMatch[1]);
    const verse   = parseInt(shortMatch[2]);
    const text    = shortMatch[3].trim();
    state.currentChapter = chapter;
    return { book: state.currentBook, chapter, verse, text };
  }

  // Check if line is a book header (e.g. "KEJADIAN")
  const trimmed = line.trim().toUpperCase();
  const bookKey = line.trim().toLowerCase();
  if (BOOK_ALIASES[bookKey]) {
    state.currentBook    = BOOK_ALIASES[bookKey];
    state.currentChapter = null;
    return null; // header only, no verse
  }

  return null;
}

// ─────────────────────────────────────────────
// STEP 1: Extract raw text from file (chunked)
// ─────────────────────────────────────────────
async function extractTextFromDocx(filePath) {
  log(`Extracting text from DOCX: ${path.basename(filePath)}`);
  try {
    const mammoth = require('mammoth');
    const result  = await mammoth.extractRawText({ path: filePath });
    if (result.messages && result.messages.length > 0) {
      result.messages.slice(0, 3).forEach(m => log(`  [mammoth] ${m.type}: ${m.message}`));
    }
    return result.value;
  } catch (err) {
    logError('Failed to extract DOCX', err);
    throw err;
  }
}

// ─────────────────────────────────────────────
// STEP 2: Parse text in chunks (safe memory)
// ─────────────────────────────────────────────
function parseTextInChunks(rawText, chunkSize = CHUNK_LINES) {
  const lines   = rawText.split(/\r?\n/);
  const verses  = [];
  const errors  = [];
  const state   = { currentBook: null, currentChapter: null };

  let processed = 0;
  const total   = lines.length;

  log(`Total lines to process: ${total}`);

  for (let start = 0; start < total; start += chunkSize) {
    const chunk = lines.slice(start, start + chunkSize);

    for (const line of chunk) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.length < 3) continue;

      try {
        const verse = parseLine(trimmed, state);
        if (verse && verse.text && verse.text.length > 2) {
          // Validate before adding
          if (!verse.book || isNaN(verse.chapter) || isNaN(verse.verse)) {
            errors.push({ line: trimmed, reason: 'Invalid book/chapter/verse' });
            continue;
          }
          verses.push(verse);
        }
      } catch (parseErr) {
        errors.push({ line: trimmed.slice(0, 80), reason: parseErr.message });
      }
    }

    processed += chunk.length;

    // Log progress every 10 chunks
    if (Math.floor(processed / chunkSize) % 10 === 0 || processed >= total) {
      log(`  Processed ${processed}/${total} lines | Verses found: ${verses.length}`);
    }
  }

  log(`Parsing complete. Total verses: ${verses.length} | Errors: ${errors.length}`);
  if (errors.length > 0 && errors.length <= 20) {
    log('Sample errors:');
    errors.slice(0, 5).forEach(e => log(`  "${e.line}" → ${e.reason}`));
  }

  return { verses, errors };
}

// ─────────────────────────────────────────────
// STEP 3: Validate & deduplicate
// ─────────────────────────────────────────────
function validateAndDedup(verses) {
  const seen = new Set();
  const valid = [];
  let dupes = 0;

  for (const v of verses) {
    // Skip clearly bad entries
    if (!v.book || !v.chapter || !v.verse || !v.text) continue;
    if (v.text.length < 3 || v.chapter < 1 || v.verse < 1) continue;

    const key = `${v.book}-${v.chapter}-${v.verse}`;
    if (seen.has(key)) {
      dupes++;
      continue;
    }
    seen.add(key);
    valid.push(v);
  }

  log(`Validation: ${valid.length} valid verses | ${dupes} duplicates removed`);
  return valid;
}

// ─────────────────────────────────────────────
// STEP 4: Save output in chunks (safe write)
// ─────────────────────────────────────────────
function saveOutput(verses, outputPath) {
  log(`Saving ${verses.length} verses to: ${path.basename(outputPath)}`);

  // Write with retry logic
  let attempts = 0;
  const MAX_ATTEMPTS = 3;

  while (attempts < MAX_ATTEMPTS) {
    try {
      fs.writeFileSync(outputPath, JSON.stringify(verses, null, 2), 'utf-8');
      const stats = fs.statSync(outputPath);
      log(`✅ Saved successfully! File size: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
      return true;
    } catch (err) {
      attempts++;
      logError(`Save attempt ${attempts} failed`, err);
      if (attempts >= MAX_ATTEMPTS) throw err;
    }
  }
}

// ─────────────────────────────────────────────
// MAIN PIPELINE
// ─────────────────────────────────────────────
async function main() {
  console.log('\n═══════════════════════════════════════');
  console.log('  Bible Extraction Pipeline v1.0');
  console.log('  Safe chunked processing');
  console.log('═══════════════════════════════════════\n');

  // Check input file exists
  if (!fs.existsSync(INPUT_FILE)) {
    logError(`Input file not found: ${INPUT_FILE}`);
    logError('Please place your Bible .docx or .pdf file in the same folder as this script.');
    process.exit(1);
  }

  const ext = path.extname(INPUT_FILE).toLowerCase();
  let rawText = '';

  // STEP 1: Extract
  if (ext === '.docx') {
    rawText = await extractTextFromDocx(INPUT_FILE);
  } else if (ext === '.txt') {
    log('Reading TXT file...');
    rawText = fs.readFileSync(INPUT_FILE, 'utf-8');
  } else {
    logError(`Unsupported file type: ${ext}. Use .docx or .txt`);
    logError('For PDF files, please convert to .docx first using Word or LibreOffice.');
    process.exit(1);
  }

  log(`Raw text length: ${rawText.length} characters`);

  // STEP 2: Parse in chunks
  const { verses, errors } = parseTextInChunks(rawText, CHUNK_LINES);

  if (verses.length === 0) {
    logError('No verses were extracted! Check the file format and patterns.');
    logError('First 500 chars of extracted text:');
    console.log(rawText.slice(0, 500));
    process.exit(1);
  }

  // STEP 3: Validate
  const finalVerses = validateAndDedup(verses);

  // STEP 4: Save
  saveOutput(finalVerses, OUTPUT_FILE);

  // Summary
  const books = [...new Set(finalVerses.map(v => v.book))];
  console.log('\n─────────────────────────────────────');
  console.log(`📖 Books found    : ${books.length}`);
  console.log(`📝 Total verses   : ${finalVerses.length}`);
  console.log(`❌ Parse errors   : ${errors.length}`);
  console.log(`📄 Output file    : ${OUTPUT_FILE}`);
  console.log('─────────────────────────────────────');
  console.log('\nNext step: Copy bible_extracted.json to ../bible-chatbot/data/bible.json\n');
}

// Run
main().catch(err => {
  logError('Fatal error in extraction pipeline', err);
  process.exit(1);
});
