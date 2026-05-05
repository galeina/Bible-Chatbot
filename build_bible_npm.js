const { Alkitab } = require('@anchovy_studios/alkitab');
const fs = require('fs');

const alkitab = new Alkitab();
const books = Alkitab.getBookList();

let allVerses = [];

for (const book of books) {
    let chapter = 1;
    while (true) {
        try {
            // Get all verses in chapter
            const verses = alkitab.getVerse(book, chapter);
            for (let v = 0; v < verses.length; v++) {
                // Remove trailing spaces from book name
                allVerses.push({
                    book: book.trim(),
                    chapter: chapter,
                    verse: v + 1,
                    text: verses[v]
                });
            }
            chapter++;
        } catch (e) {
            console.log(`Processed ${book.trim()} (total ${chapter-1} chapters)`);
            break;
        }
    }
}

console.log(`Total verses extracted: ${allVerses.length}`);
fs.writeFileSync('bible-chatbot/data/bible.json', JSON.stringify(allVerses, null, 2));
console.log('Saved perfect dataset to bible-chatbot/data/bible.json!');
