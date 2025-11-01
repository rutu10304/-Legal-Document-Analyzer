# ⚖️ Legal Document Analyzer

An AI-powered **Legal Document Summarizer & Comparator** designed to simplify lengthy **court judgments and case documents** — often 60–70 pages long — by providing concise summaries and comparative insights.

This app can:
- 🧾 Summarize legal judgments, case laws, or petitions from **Indian Kanoon** or any URL.
- ⚖️ Compare two legal documents or cases to highlight **similarities, differences, and precedents**.
- 📂 Accept file uploads (`.pdf`, `.txt`, `.md`) or direct text input.
- 🌐 Work with **copy-pasted text**, **uploaded documents**, or **case URLs**.

---

## 🚀 Features

✅ **Smart Legal Summarization**
- Uses **Gemini 2.5 Flash** for precise, point-wise summaries  
- Handles complex legal documents from Indian Kanoon and other sources  

✅ **Document Comparison**
- Compares two legal documents (via files or URLs)
- Highlights **similarities, differences, and comparative case analysis**

✅ **Flexible Input Options**
- 📝 Paste text manually  
- 📁 Upload `.pdf`, `.txt`, or `.md`  
- 🔗 Paste a URL (e.g., Indian Kanoon case page)

✅ **Live Legal News**
- Fetches trending legal headlines from NewsAPI  

✅ **Modern UI**
- Built with **HTML, JS, and Flask backend**
- Includes **dark/light mode**, drag-and-drop upload, and instant output view  

---

## 🧩 Tech Stack

**Frontend:**
- HTML5, CSS3, JavaScript (Vanilla)
- PDF.js for client-side reading
- Responsive and minimal UI

**Backend:**
- Flask + Flask-CORS  
- Gemini API (`google-generativeai`)  
- pdfplumber (for PDF text extraction)  
- BeautifulSoup (for scraping legal text from URLs)

---

## 📁 Project Structure
