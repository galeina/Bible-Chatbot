import fitz
import re
import json

books_list = [
    'KEJADIAN', 'KELUARAN', 'IMAMAT', 'BILANGAN', 'ULANGAN', 'YOSUA', 'HAKIM-HAKIM', 'RUT', '1 SAMUEL', '2 SAMUEL', 
    '1 RAJA-RAJA', '2 RAJA-RAJA', '1 TAWARIKH', '2 TAWARIKH', 'EZRA', 'NEHEMIA', 'ESTER', 'AYUB', 'MAZMUR', 'AMSAL', 
    'PENGKHOTBAH', 'KIDUNG AGUNG', 'YESAYA', 'YEREMIA', 'RATAPAN', 'YEHEZKIEL', 'DANIEL', 'HOSEA', 'YOEL', 'AMOS', 
    'OBAJA', 'YUNUS', 'MIKHA', 'NAHUM', 'HABAKUK', 'ZEFANYA', 'HAGAI', 'ZAKHARIA', 'MALEAKHI', 'MATIUS', 'MARKUS', 
    'LUKAS', 'YOHANES', 'KISAH PARA RASUL', 'ROMA', '1 KORINTUS', '2 KORINTUS', 'GALATIA', 'EFESUS', 'FILIPI', 
    'KOLOSE', '1 TESALONIKA', '2 TESALONIKA', '1 TIMOTIUS', '2 TIMOTIUS', 'TITUS', 'FILEMON', 'IBRANI', 'YAKOBUS', 
    '1 PETRUS', '2 PETRUS', '1 YOHANES', '2 YOHANES', '3 YOHANES', 'YUDAS', 'WAHYU'
]

def parse_bible():
    doc = fitz.open("KEJADIAN - WAHYU.pdf")
    verses = []
    
    current_book = ""
    current_chapter = 0
    current_verse = 0
    current_text = ""
    
    def save_verse():
        nonlocal current_text
        if current_book and current_chapter > 0 and current_verse > 0 and current_text.strip():
            verses.append({
                "book": current_book.title(),
                "chapter": current_chapter,
                "verse": current_verse,
                "text": current_text.strip()
            })
        current_text = ""

    for i, page in enumerate(doc):
        text = page.get_text()
        lines = text.split('\n')
        
        for line in lines:
            line = line.strip()
            if not line: continue
            
            # 1. Match Book + Chapter: "KEJADIAN 1"
            book_chap_match = None
            for b in books_list:
                if line.upper().startswith(b):
                    rest = line[len(b):].strip()
                    chap_m = re.match(r'^(\d+)', rest)
                    if chap_m:
                        book_chap_match = (b, int(chap_m.group(1)))
                        break
            
            if book_chap_match:
                save_verse()
                current_book = book_chap_match[0]
                current_chapter = book_chap_match[1]
                current_verse = 0
                continue
            
            # 1b. Match standalone Book (sometimes on its own line)
            if line.upper() in books_list:
                save_verse()
                current_book = line.upper()
                current_chapter = 1
                current_verse = 0
                continue
                
            # 1c. Match PASAL \d+
            pasal_m = re.match(r'^PASAL\s+(\d+)', line, re.IGNORECASE)
            if pasal_m:
                save_verse()
                current_chapter = int(pasal_m.group(1))
                current_verse = 0
                continue

            # 2. Match verse start: "1:1 Pada mulanya" or just "31:11"
            vm1 = re.match(r'^(\d+):(\d+)(?:\s+(.*))?$', line)
            if vm1:
                save_verse()
                current_chapter = int(vm1.group(1))
                current_verse = int(vm1.group(2))
                if vm1.group(3):
                    current_text = vm1.group(3)
                continue
                
            # 3. Match verse start: "1. Ada seorang" or "1 Dan" or "21. Lalu"
            vm2 = re.match(r'^(\d+)[\.\s]+(.*)$', line)
            if vm2:
                # To avoid matching list items or false positives, we assume it's a verse if we have a valid chapter
                if current_chapter > 0:
                    save_verse()
                    current_verse = int(vm2.group(1))
                    current_text = vm2.group(2)
                    continue
            
            # 4. Ignore headers or titles like "Judul Perikop:"
            if "Judul Perikop" in line or line.startswith('(') and line.endswith(')'):
                continue
                
            # Append text to current verse
            if current_verse > 0:
                current_text += " " + line
                
        if i % 200 == 0:
            print(f"Processed {i} pages...")

    save_verse()
    doc.close()
    
    print(f"Total extracted verses: {len(verses)}")
    with open("bible-chatbot/data/bible.json", "w", encoding="utf-8") as f:
        json.dump(verses, f, ensure_ascii=False, indent=2)

if __name__ == '__main__':
    parse_bible()
