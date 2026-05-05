# Bible Chatbot with Simple RAG

Chatbot berbasis Alkitab (Kejadian – Wahyu) menggunakan Google Gemini AI dan RAG (Retrieval-Augmented Generation).

---

## 🚀 Cara Menjalankan

### 1. Masuk ke folder project
```
cd bible-chatbot
```

### 2. Install dependencies (jika belum)
```
npm install
```

### 3. Set Gemini API Key
Edit file `.env`:
```
GEMINI_API_KEY=masukkan_api_key_anda_di_sini
SESSION_SECRET=bible_chatbot_secret_2024
PORT=3000
```

Dapatkan API Key gratis di: https://aistudio.google.com/app/apikey

### 4. Jalankan server
```
npm start
```

### 5. Buka browser
```
http://localhost:3000
```

---

## 📁 Struktur Project

```
bible-chatbot/
├── backend/
│   ├── server.js     ← Express server + API routes
│   ├── db.js         ← SQLite database setup
│   ├── auth.js       ← Autentikasi & session
│   └── rag.js        ← Vector/keyword search RAG engine
├── frontend/
│   ├── index.html    ← Halaman login/register
│   ├── chat.html     ← Halaman chat utama
│   ├── script.js     ← Frontend JavaScript
│   └── style.css     ← Styling (dark mode)
├── data/
│   └── bible.json    ← 15,978 ayat Alkitab
├── .env              ← API Keys & config
└── package.json
```

---

## 🔑 API Endpoints

| Method | Endpoint    | Deskripsi            |
|--------|-------------|----------------------|
| POST   | /register   | Daftar akun baru     |
| POST   | /login      | Login                |
| POST   | /logout     | Logout               |
| GET    | /me         | Info user aktif      |
| POST   | /chat       | Kirim pesan ke AI    |
| GET    | /history    | Riwayat percakapan   |
| GET    | /status     | Status server        |

---

## 📖 Fitur

- ✅ Login / Register dengan session
- ✅ 15,978 ayat Alkitab (Kejadian – Wahyu)
- ✅ Pencarian ayat berbasis keyword (cepat, selalu berfungsi)
- ✅ Semantic search dengan Gemini Embedding (opsional)
- ✅ Jawaban AI dengan referensi ayat
- ✅ Riwayat chat tersimpan di SQLite
- ✅ UI dark mode modern
- ✅ Quick prompts untuk pertanyaan populer
- ✅ Responsif untuk mobile
