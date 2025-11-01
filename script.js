document.addEventListener('DOMContentLoaded', () => {
    // Your local Flask backend URL
    const API_BASE_URL = 'http://127.0.0.1:5000';

    // --- NEW: NewsAPI ---
    // IMPORTANT: Replace 'YOUR_API_KEY' with your actual NewsAPI key
    // Get one for free at https://newsapi.org/
    const NEWS_API_KEY = '94d9777ff3034e27b52e1a70b5742107'; 
    const NEWS_API_URL = `https://newsapi.org/v2/top-headlines?q=law%20OR%20legal%20OR%20judiciary&pageSize=5&apiKey=${NEWS_API_KEY}`;
    
    const fallbackNews = [
        {
            "title": "Supreme Court to Rule on Major Tech Privacy Case",
            "description": "The Supreme Court has agreed to hear a landmark case that could redefine digital privacy rights for millions of technology users across the country.",
            "url": "#",
            "publishedAt": "2025-10-29T01:00:00Z",
            "source": { "name": "Legal Times" }
        },
        {
            "title": "New Judiciary Reforms Proposed in Congress",
            "description": "A bipartisan group of senators introduced a new bill aimed at reforming federal judiciary appointments and term limits.",
            "url": "#",
            "publishedAt": "2025-10-28T18:30:00Z",
            "source": { "name": "The Law Review" }
        },
        {
            "title": "Corporate Law Merger Sees Two Giants Combine",
            "description": "In a deal valued at over $50 billion, two of the largest corporate law firms have announced a merger, sending ripples through the legal industry.",
            "url": "#",
            "publishedAt": "2025-10-28T15:45:00Z",
            "source": { "name": "Corporate Brief" }
        }
    ];

    // --- State ---
    let activeTopTab = 'summarize'; // 'summarize', 'compare', 'legalNews'
    let activeSummarizeTab = 'upload'; // 'paste', 'upload', 'url'
    let activeCompareTab = 'files'; // 'files', 'urls'
    let uploadedFile = null;
    let uploadedFile1 = null;
    let uploadedFile2 = null;

    // --- Top Nav Elements ---
    const navSummarize = document.getElementById('navSummarize');
    const navCompare = document.getElementById('navCompare');
    const summarizePanel = document.getElementById('summarizePanel');
    const comparePanel = document.getElementById('comparePanel');
    const allPanels = [summarizePanel, comparePanel];
    const allNavLinks = [navSummarize, navCompare];

    // --- News Ticker Elements ---
    const newsTicker = document.getElementById('newsTicker');
    const newsTickerLink = document.getElementById('newsTickerLink');
    const newsTickerTitle = document.getElementById('newsTickerTitle');
    const newsTickerClose = document.getElementById('newsTickerClose');

    // --- Theme Toggle Elements ---
    const themeToggle = document.getElementById('themeToggleBtn');
    const body = document.body;
    const sunIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;
    const moonIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;

    // --- Summarize Tab Elements ---
    const tabPaste = document.getElementById('tabPaste');
    const tabUpload = document.getElementById('tabUpload');
    const tabUrl = document.getElementById('tabUrl');
    const pasteArea = document.getElementById('pasteArea');
    const fileUploadArea = document.getElementById('fileUploadArea');
    const urlArea = document.getElementById('urlArea');
    const inputText = document.getElementById('inputText');
    const fileInput = document.getElementById('fileInput');
    const fileDropZone = document.getElementById('fileDropZone');
    const fileNameDisplay = document.getElementById('fileName');
    const urlInput = document.getElementById('urlInput');
    const summarizeBtn = document.getElementById('summarizeBtn');

    // --- Compare Tab Elements ---
    const tabCompareFiles = document.getElementById('tabCompareFiles');
    const tabCompareUrls = document.getElementById('tabCompareUrls');
    const compareFilesArea = document.getElementById('compareFilesArea');
    const compareUrlsArea = document.getElementById('compareUrlsArea');
    const fileInput1 = document.getElementById('fileInput1');
    const fileNameDisplay1 = document.getElementById('fileName1');
    const fileInput2 = document.getElementById('fileInput2');
    const fileNameDisplay2 = document.getElementById('fileName2');
    const urlInput1 = document.getElementById('urlInput1');
    const urlInput2 = document.getElementById('urlInput2');
    const compareBtn = document.getElementById('compareBtn');

    // --- Output Elements ---
    const outputTitle = document.getElementById('outputTitle');
    const outputPlaceholder = document.getElementById('outputPlaceholder');
    const loadingIndicator = document.getElementById('loadingIndicator');
    const loadingText = document.getElementById('loadingText');
    const outputText = document.getElementById('outputText');
    const errorMessage = document.getElementById('errorMessage');
    const copyBtn = document.getElementById('copyBtn');
    const copySuccess = document.getElementById('copySuccess');


    // --- THEME TOGGLE LOGIC ---
    function applyTheme(theme) {
        if (theme === 'light') {
            body.classList.add('light-theme');
            themeToggle.innerHTML = moonIcon;
        } else {
            body.classList.remove('light-theme');
            themeToggle.innerHTML = sunIcon;
        }
    }

    function toggleTheme() {
        const isLight = body.classList.toggle('light-theme');
        const newTheme = isLight ? 'light' : 'dark';
        applyTheme(newTheme);
        localStorage.setItem('theme', newTheme);
    }

    // Apply saved theme on load
    const savedTheme = localStorage.getItem('theme') || 'dark';
    applyTheme(savedTheme);
    themeToggle.addEventListener('click', toggleTheme);


    // --- PDF Reader Function ---
    async function readPdfFile(file) {
        // Check if pdfjsLib is loaded
        if (typeof pdfjsLib === 'undefined') {
            console.error("pdf.js library is not loaded.");
            return Promise.reject(new Error("PDF library not loaded."));
        }
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = async (event) => {
                try {
                    const typedarray = new Uint8Array(event.target.result);
                    const pdf = await pdfjsLib.getDocument({ data: typedarray }).promise;
                    let pdfText = '';
                    for (let i = 1; i <= pdf.numPages; i++) {
                        const page = await pdf.getPage(i);
                        const textContent = await page.getTextContent();
                        pdfText += textContent.items.map(item => item.str).join(' ') + '\n';
                    }
                    resolve(pdfText);
                } catch (err) {
                    reject(new Error('Failed to read PDF file.'));
                }
            };
            reader.onerror = () => reject(new Error('Failed to read file.'));
            reader.readAsArrayBuffer(file);
        });
    }

    // --- UI Reset/Show Functions ---
    function resetUI() {
        errorMessage.classList.add('hidden');
        errorMessage.textContent = '';
        copySuccess.classList.add('hidden');
        outputPlaceholder.classList.add('hidden');
        outputText.textContent = '';
        copyBtn.classList.add('hidden');
    }

    function showLoading(message) {
        loadingText.textContent = message;
        loadingIndicator.classList.remove('hidden');
        if (summarizeBtn) summarizeBtn.disabled = true;
        if (compareBtn) compareBtn.disabled = true;
    }

    function hideLoading() {
        loadingIndicator.classList.add('hidden');
        if (summarizeBtn) summarizeBtn.disabled = false;
        if (compareBtn) compareBtn.disabled = false;
    }

    function showError(message) {
        hideLoading();
        errorMessage.textContent = message;
        errorMessage.classList.remove('hidden');
        outputPlaceholder.classList.remove('hidden');
        outputPlaceholder.textContent = 'An error occurred. See message below.';
    }

    function showSuccess(text) {
        hideLoading();
        outputText.innerHTML = text; // Use innerHTML to render bold/headings
        copyBtn.classList.remove('hidden');
    }

    // --- TOP NAV TAB SWITCHING ---
    function showPanel(panelToShow, activeLink) {
        // Hide all panels
        allPanels.forEach(panel => panel && panel.classList.remove('active'));
        
        // Deactivate all nav links
        allNavLinks.forEach(link => link && link.classList.remove('active'));

        // Show the correct panel
        if (panelToShow) {
            panelToShow.classList.add('active');
        }
        
        // Activate the correct nav link
        if (activeLink) {
            activeLink.classList.add('active');
        }

        // Update active tab state
        activeTopTab = panelToShow ? panelToShow.id.replace('Panel', '') : ''; // e.g., 'summarize'
        
        // Reset UI and update title
        resetUI();
        if (activeTopTab === 'summarize') {
            outputTitle.textContent = 'Summary';
            outputPlaceholder.textContent = 'Your summary will appear here...';
        } else if (activeTopTab === 'compare') {
            outputTitle.textContent = 'Comparison';
            outputPlaceholder.textContent = 'Your comparison will appear here...';
        } else if (activeTopTab === 'legalNews') {
            // Special case for news panel, hide the output card
            outputTitle.textContent = 'Legal News';
            outputPlaceholder.textContent = 'Click the bell icon to see news.';
        }
        outputPlaceholder.classList.remove('hidden');
    }

    navSummarize.addEventListener('click', (e) => {
        e.preventDefault();
        showPanel(summarizePanel, navSummarize);
    });

    navCompare.addEventListener('click', (e) => {
        e.preventDefault();
        showPanel(comparePanel, navCompare);
    });


    // --- Summarize Sub-Tab Switching ---
    function setSummarizeTab(tabName) {
        activeSummarizeTab = tabName;
        
        [tabPaste, tabUpload, tabUrl].forEach(btn => btn.classList.remove('active'));
        [pasteArea, fileUploadArea, urlArea].forEach(area => area.classList.add('hidden'));

        if (tabName === 'paste') {
            tabPaste.classList.add('active');
            pasteArea.classList.remove('hidden');
        } else if (tabName === 'upload') {
            tabUpload.classList.add('active');
            fileUploadArea.classList.remove('hidden');
        } else if (tabName === 'url') {
            tabUrl.classList.add('active');
            urlArea.classList.remove('hidden');
        }
    }
    tabPaste.addEventListener('click', () => setSummarizeTab('paste'));
    tabUpload.addEventListener('click', () => setSummarizeTab('upload'));
    tabUrl.addEventListener('click', () => setSummarizeTab('url'));

    // --- Compare Sub-Tab Switching ---
    function setCompareTab(tabName) {
        activeCompareTab = tabName;

        [tabCompareFiles, tabCompareUrls].forEach(btn => btn.classList.remove('active'));
        [compareFilesArea, compareUrlsArea].forEach(area => area.classList.add('hidden'));

        if (tabName === 'files') {
            tabCompareFiles.classList.add('active');
            compareFilesArea.classList.remove('hidden');
        } else if (tabName === 'urls') {
            tabCompareUrls.classList.add('active');
            compareUrlsArea.classList.remove('hidden');
        }
    }
    tabCompareFiles.addEventListener('click', () => setCompareTab('files'));
    tabCompareUrls.addEventListener('click', () => setCompareTab('urls'));


    // --- File Handling (Summarize) ---
    function handleFile(file) {
        if (file) {
            if (!['text/plain', 'text/markdown', 'application/pdf'].includes(file.type)) {
                showError("Invalid file type. Please upload .txt, .md, or .pdf");
                return;
            }
            uploadedFile = file;
            fileNameDisplay.textContent = file.name;
        }
    }
    fileInput.addEventListener('change', () => handleFile(fileInput.files[0]));
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        fileDropZone.addEventListener(eventName, e => { e.preventDefault(); e.stopPropagation(); }, false);
    });
    ['dragenter', 'dragover'].forEach(eventName => {
        fileDropZone.addEventListener(eventName, () => fileDropZone.classList.add('hover'), false);
    });
    ['dragleave', 'drop'].forEach(eventName => {
        fileDropZone.addEventListener(eventName, () => fileDropZone.classList.remove('hover'), false);
    });
    fileDropZone.addEventListener('drop', (e) => handleFile(e.dataTransfer.files[0]), false);

    // --- File Handling (Compare) ---
    fileInput1.addEventListener('change', () => {
        uploadedFile1 = fileInput1.files[0];
        if (uploadedFile1) fileNameDisplay1.textContent = uploadedFile1.name;
    });
    fileInput2.addEventListener('change', () => {
        uploadedFile2 = fileInput2.files[0];
        if (uploadedFile2) fileNameDisplay2.textContent = uploadedFile2.name;
    });

    // --- Main API Call Functions ---

    // SUMMARIZE
    summarizeBtn.addEventListener('click', async () => {
        resetUI();
        showLoading('Generating summary...');
        outputTitle.textContent = 'Summary';

        try {
            let endpoint = '';
            let payload = {};

            if (activeSummarizeTab === 'paste') {
                const text = inputText.value;
                if (!text.trim()) throw new Error("Pasted text is empty.");
                endpoint = '/summarize-text';
                payload = {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ text: text })
                };
            } else if (activeSummarizeTab === 'upload') {
                if (!uploadedFile) throw new Error("No file selected.");
                endpoint = '/summarize-file';
                const formData = new FormData();
                formData.append('documentFile', uploadedFile);
                payload = { method: 'POST', body: formData };
            } else if (activeSummarizeTab === 'url') {
                const url = urlInput.value;
                if (!url.trim()) throw new Error("No URL provided.");
                endpoint = '/summarize-url';
                payload = {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ url: url })
                };
            }
            
            const response = await fetch(`${API_BASE_URL}${endpoint}`, payload);
            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || `HTTP error! status: ${response.status}`);
            }
            
            // Format the text for better HTML rendering (bolding, lists)
            let formattedText = result.summary
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // Bold
                .replace(/^- (.*)/gm, '<li>$1</li>'); // List items
            
            showSuccess(formattedText);

        } catch (err) {
            showError(err.message);
        }
    });

    // COMPARE
    compareBtn.addEventListener('click', async () => {
        resetUI();
        showLoading('Generating comparison...');
        outputTitle.textContent = 'Comparison';

        try {
            let endpoint = '';
            let payload = {};

            if (activeCompareTab === 'files') {
                if (!uploadedFile1 || !uploadedFile2) throw new Error("Please upload both documents.");
                endpoint = '/compare-documents';
                const formData = new FormData();
                formData.append('documentFile1', uploadedFile1);
                formData.append('documentFile2', uploadedFile2);
                payload = { method: 'POST', body: formData };

            } else if (activeCompareTab === 'urls') {
                const url1 = urlInput1.value;
                const url2 = urlInput2.value;
                if (!url1.trim() || !url2.trim()) throw new Error("Please provide both URLs.");
                endpoint = '/compare-urls';
                payload = {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ url1: url1, url2: url2 })
                };
            }
            
            const response = await fetch(`${API_BASE_URL}${endpoint}`, payload);
            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || `HTTP error! status: ${response.status}`);
            }
            
            // Format the text for better HTML rendering
            let formattedText = result.comparison
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // Bold
                .replace(/^- (.*)/gm, '<li>$1</li>') // Fixed typo here
                .replace(/^(\d\.\s.*\*\*)/gm, '<h3>$1</h3>'); // Headings

            showSuccess(formattedText);

        } catch (err) {
            showError(err.message);
        }
    });


    // --- Copy Button ---
    copyBtn.addEventListener('click', () => {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = outputText.innerHTML;
        
        // Convert HTML back to plain text for clipboard
        tempDiv.querySelectorAll('li').forEach(li => {
            li.textContent = `\n- ${li.textContent}`;
        });
        tempDiv.querySelectorAll('strong').forEach(el => {
           el.textContent = `**${el.textContent}**`;
        });
         tempDiv.querySelectorAll('h3').forEach(el => {
           el.textContent = `\n\n${el.textContent}\n`;
        });

        const textToCopy = tempDiv.textContent.trim() || outputText.textContent.trim();
        
        navigator.clipboard.writeText(textToCopy).then(() => {
            copySuccess.classList.remove('hidden');
            setTimeout(() => copySuccess.classList.add('hidden'), 2000);
        }).catch(err => {
            // Fallback
            try {
                const textArea = document.createElement('textarea');
                textArea.value = textToCopy;
                textArea.style.position = 'fixed'; // Avoid scrolling
                textArea.style.opacity = '0';
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
                
                copySuccess.classList.remove('hidden');
                setTimeout(() => copySuccess.classList.add('hidden'), 2000);
            } catch (copyErr) {
                console.error('Copy failed:', copyErr);
                showError('Failed to copy text.');
            }
        });
    });

    // --- LEGAL NEWS TICKER LOGIC ---
    
    /**
     * Toggles the visibility of the news ticker.
     * @param {boolean} show - True to show, false to hide.
     */
    function toggleNewsTicker(show) {
        if (show) {
            newsTicker.classList.remove('hidden');
        } else {
            newsTicker.classList.add('hidden');
        }
    }

    /**
     * Formats a date string (e.g., "2025-10-29T01:08:00Z") into a readable format.
     * @param {string} dateString - The ISO 8601 date string.
     * @returns {string} A readable date/time (e.g., "Oct 28, 2025, 8:08 PM")
     */
    function formatNewsDate(dateString) {
        if (!dateString) return 'Just now';
        try {
            return new Date(dateString).toLocaleString(undefined, {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: 'numeric',
            });
        } catch (e) {
            return dateString;
        }
    }


    /**
     * Fetches news from NewsAPI or uses fallback data.
     */
    async function fetchLegalNews() {
        if (NEWS_API_KEY === 'YOUR_API_KEY') {
            console.warn("NewsAPI key is not set. Using fallback data.");
            showNewsTicker(fallbackNews[0]); // Show first news item in ticker
            return;
        }

        try {
            const response = await fetch(NEWS_API_URL);
            
            // Handle API key error (401) or other fetch errors
            if (!response.ok) {
                if (response.status === 401) {
                    console.error("NewsAPI Error: Invalid API key. Using fallback data.");
                } else {
                    console.error(`NewsAPI Error: ${response.statusText}. Using fallback data.`);
                }
                throw new Error('Using fallback'); // Trigger catch block
            }
            
            const data = await response.json();
            
            if (data.status === 'ok' && data.articles.length > 0) {
                showNewsTicker(data.articles[0]); // Show first news item in ticker
            } else {
                console.log("No news found");
            }
            
        } catch (error) {
            // Use fallback data if fetch fails for any reason
            showNewsTicker(fallbackNews[0]);
        }
    }
    
    /**
     * Shows a single news item in the ticker.
     * @param {Object} article - A single article object.
     */
    function showNewsTicker(article) {
        if (!article) return;
        
        newsTickerTitle.textContent = article.title || 'No Title';
        newsTickerLink.href = article.url || '#';
        toggleNewsTicker(true);
    }

    // News Ticker Event Listeners
    newsTickerClose.addEventListener('click', () => toggleNewsTicker(false));
    
    // Close news ticker on 'Escape' key press
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !newsTicker.classList.contains('hidden')) {
            toggleNewsTicker(false);
        }
    });

    // --- Initial Page Load ---
    
    // Set default panel
    showPanel(summarizePanel, navSummarize);
    
    // Fetch news on page load
    fetchLegalNews();

});

