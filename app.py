import os
import io
import requests
from bs4 import BeautifulSoup
import google.generativeai as genai
import pdfplumber
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
 
# Load environment variables
load_dotenv()

app = Flask(__name__)
# Allow requests from your frontend
CORS(app, resources={r"/*": {"origins": "*"}}) 

# --- Gemini API Configuration ---
GEMINI_API_KEY = os.getenv('GEMINI_API_KEY')
if not GEMINI_API_KEY:
    raise ValueError("GEMINI_API_KEY environment variable not set.")

try:
    genai.configure(api_key=GEMINI_API_KEY)
    model = genai.GenerativeModel('gemini-2.5-flash-preview-09-2025')
except Exception as e:
    app.logger.error(f"Failed to configure Gemini: {e}")
    raise

# --- Helper Function to call Gemini (Summarize) ---
def _call_gemini(text):
    """
    Calls the Gemini API with the given text and returns the summary.
    Includes robust error handling for empty/blocked responses.
    """
    if not text.strip():
        return "Error: The document text is empty."

    # --- UPDATED PROMPT ---
    prompt = (
        "You are an expert legal summarization agent. "
        "Analyze the following legal document and provide a concise, point-wise summary. "
        "Your summary should be formatted as a list where each point starts with a single dash ('-'), capturing the core legal arguments, the main issue(s), and the final judgment or conclusion."
        "\n\n--- DOCUMENT START ---\n"
        f"{text}"
        "\n--- DOCUMENT END ---\n"
        "\nCONCISE POINT-WISE SUMMARY:"
    )
    # --- END UPDATED PROMPT ---
    
    try:
        # Generate the content
        response = model.generate_content(prompt)
        
        # 1. The "happy path": Check if 'parts' has content
        if response.parts:
            return response.parts[0].text
            
        # 2. If no parts, check *why*. It's likely a safety block.
        if response.prompt_feedback and response.prompt_feedback.block_reason:
            reason = response.prompt_feedback.block_reason
            app.logger.warn(f"Gemini request blocked for safety reasons: {reason}")
            # Send a user-friendly error to the frontend
            return f"Error: The content could not be summarized. The request was blocked for safety reasons: {reason}"
            
        # 3. If no parts and no block, it's an unknown empty response.
        app.logger.warn("Gemini returned an empty response with no block reason.")
        return "Error: The model returned an empty response. The document might be empty or unsupported."

    except Exception as e:
        # Catch any other unexpected errors (e.g., API key invalid)
        app.logger.error(f"Gemini API call failed unexpectedly: {e}")
        return f"An unexpected API error occurred: {str(e)}"

# --- Helper Function to call Gemini (Compare) ---
def _call_gemini_comparison(text1, text2):
    """
    Calls the Gemini API with two texts and returns a comparative analysis.
    """
    if not text1.strip() or not text2.strip():
        return "Error: One or both of the documents are empty."

    prompt = (
        "You are an expert legal analyst. "
        "Analyze the two legal documents provided below. Provide a comparative summary that includes:"
        "\n1. **Similarities**: Key points, legal arguments, or judgments that are similar."
        "\n2. **Differences**: Key points, legal arguments, or judgments that differ."
        "\n3. **Comparative Case Study**: A brief analysis of how these documents relate, contrast, or set precedents for each other."
        "\n\nFormat the output clearly with these headings. Use dashes (-) for bullet points under each heading."
        "\n\n--- DOCUMENT 1 START ---\n"
        f"{text1}"
        "\n--- DOCUMENT 1 END ---\n"
        "\n\n--- DOCUMENT 2 START ---\n"
        f"{text2}"
        "\n--- DOCUMENT 2 END ---\n"
        "\nCOMPARATIVE ANALYSIS:"
    )
    
    try:
        response = model.generate_content(prompt)
        
        if response.parts:
            return response.parts[0].text
            
        if response.prompt_feedback and response.prompt_feedback.block_reason:
            reason = response.prompt_feedback.block_reason
            app.logger.warn(f"Gemini request blocked for safety reasons: {reason}")
            return f"Error: The comparison could not be generated. The request was blocked for safety reasons: {reason}"
            
        app.logger.warn("Gemini returned an empty response for comparison.")
        return "Error: The model returned an empty response. The documents might be unsupported."

    except Exception as e:
        app.logger.error(f"Gemini API call failed unexpectedly: {e}")
        return f"An unexpected API error occurred: {str(e)}"


# --- Helper Function to extract text from PDF ---
def _extract_text_from_pdf(file_stream):
    """Extracts text from a PDF file stream."""
    text = ""
    try:
        # pdfplumber works with file-like objects, which file_stream is
        with pdfplumber.open(file_stream) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
        return text
    except Exception as e:
        app.logger.error(f"Failed to extract text from PDF: {e}")
        return f"Error: Failed to extract text from PDF: {str(e)}" # Return error string

# --- Helper Function to read any file type ---
def _get_text_from_file(file_storage):
    """Reads a Flask FileStorage object and returns its text content."""
    try:
        if not file_storage:
            return "Error: No file provided."
        
        if file_storage.filename == '':
            return "Error: No file selected."

        document_text = ""
        # Read the file into a BytesIO object once
        file_stream = io.BytesIO(file_storage.read())
        
        if file_storage.mimetype == 'application/pdf':
            document_text = _extract_text_from_pdf(file_stream)
        elif file_storage.mimetype in ['text/plain', 'text/markdown']:
            document_text = file_stream.getvalue().decode('utf-8')
        else:
            return "Error: Unsupported file type. Please use .txt, .md, or .pdf"

        if not document_text.strip():
            return "Error: File is empty or could not be read."
        
        return document_text # Return text on success
    
    except Exception as e:
        app.logger.error(f"Error reading file stream: {e}")
        return f"Error: Could not read file: {str(e)}"


# --- Helper Function to extract text from URL ---
def _extract_text_from_url(url):
    """Fetches content from a URL and extracts the text."""
    try:
        headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/58.0.3029.110 Safari/537.36'}
        response = requests.get(url, headers=headers, timeout=10)
        response.raise_for_status()  # Raise an error for bad status codes

        content_type = response.headers.get('content-type', '').lower()
        
        if 'application/pdf' in content_type:
            pdf_stream = io.BytesIO(response.content)
            return _extract_text_from_pdf(pdf_stream)
        
        elif 'text/html' in content_type:
            soup = BeautifulSoup(response.content, 'html.parser')
            for script_or_style in soup(["script", "style"]):
                script_or_style.decompose()
            text = soup.get_text()
            lines = (line.strip() for line in text.splitlines())
            chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
            text = '\n'.join(chunk for chunk in chunks if chunk)
            return text
            
        elif 'text/plain' in content_type:
            return response.text
            
        else:
            return f"Error: Unsupported content type '{content_type}' at URL."

    except requests.exceptions.RequestException as e:
        app.logger.error(f"Failed to fetch URL: {e}")
        return f"Error: Failed to fetch the URL. Please check the link and try again."
    except Exception as e:
        app.logger.error(f"Error processing URL content: {e}")
        return f"Error: An error occurred while processing the URL's content."

# --- API Endpoints ---
@app.route('/summarize-text', methods=['POST', 'OPTIONS'])
def summarize_text():
    try:
        if request.method == 'OPTIONS':
            return _build_cors_preflight_response()
        
        data = request.get_json()
        if 'text' not in data:
            return jsonify({'error': 'No text provided'}), 400
        
        document_text = data['text']
        summary = _call_gemini(document_text)

        if summary.startswith("Error:"):
            return jsonify({'error': summary}), 500
            
        return jsonify({'summary': summary})
        
    except Exception as e:
        app.logger.error(f"Error in /summarize-text: {e}")
        return jsonify({'error': f'An internal server error occurred: {str(e)}'}), 500

@app.route('/summarize-file', methods=['POST', 'OPTIONS'])
def summarize_file():
    try:
        if request.method == 'OPTIONS':
            return _build_cors_preflight_response()
            
        if 'documentFile' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
            
        file = request.files['documentFile']
        document_text = _get_text_from_file(file)

        if document_text.startswith("Error:"):
            return jsonify({'error': document_text}), 400

        summary = _call_gemini(document_text)

        if summary.startswith("Error:"):
            return jsonify({'error': summary}), 500

        return jsonify({'summary': summary})

    except Exception as e:
        app.logger.error(f"Error in /summarize-file: {e}")
        return jsonify({'error': f'An internal server error occurred: {str(e)}'}), 500

@app.route('/summarize-url', methods=['POST', 'OPTIONS'])
def summarize_url():
    try:
        if request.method == 'OPTIONS':
            return _build_cors_preflight_response()
            
        data = request.get_json()
        if 'url' not in data:
            return jsonify({'error': 'No URL provided'}), 400
        
        url = data['url']
        document_text = _extract_text_from_url(url)

        if document_text.startswith("Error:"):
            return jsonify({'error': document_text}), 500
        
        if not document_text.strip():
            return jsonify({'error': 'Could not extract any text from the URL.'}), 400
        
        summary = _call_gemini(document_text)

        if summary.startswith("Error:"):
            return jsonify({'error': summary}), 500
            
        return jsonify({'summary': summary})

    except Exception as e:
        app.logger.error(f"Error in /summarize-url: {e}")
        return jsonify({'error': f'An internal server error occurred: {str(e)}'}), 500

# --- Compare Documents Endpoint (Files) ---
@app.route('/compare-documents', methods=['POST', 'OPTIONS'])
def compare_documents():
    try:
        if request.method == 'OPTIONS':
            return _build_cors_preflight_response()
            
        if 'documentFile1' not in request.files or 'documentFile2' not in request.files:
            return jsonify({'error': 'Two files are required for comparison.'}), 400
        
        file1 = request.files['documentFile1']
        file2 = request.files['documentFile2']

        text1 = _get_text_from_file(file1)
        if text1.startswith("Error:"):
            return jsonify({'error': f'Error with Document 1: {text1}'}), 400
            
        text2 = _get_text_from_file(file2)
        if text2.startswith("Error:"):
            return jsonify({'error': f'Error with Document 2: {text2}'}), 400

        comparison = _call_gemini_comparison(text1, text2)

        if comparison.startswith("Error:"):
            return jsonify({'error': comparison}), 500

        return jsonify({'comparison': comparison})

    except Exception as e:
        app.logger.error(f"Error in /compare-documents: {e}")
        return jsonify({'error': f'An internal server error occurred: {str(e)}'}), 500

# --- Compare Documents Endpoint (URLs) ---
# ***** THIS IS THE FIX *****
@app.route('/compare-urls', methods=['POST', 'OPTIONS'])
def compare_urls():
    try:
        # Handle the pre-flight OPTIONS request
        if request.method == 'OPTIONS':
            return _build_cors_preflight_response()
            
        # Handle the POST request
        data = request.get_json()
        if 'url1' not in data or 'url2' not in data:
            return jsonify({'error': 'Two URLs are required for comparison.'}), 400
        
        url1 = data['url1']
        url2 = data['url2']

        text1 = _extract_text_from_url(url1)
        if text1.startswith("Error:"):
            return jsonify({'error': f'Error with URL 1: {text1}'}), 400
            
        text2 = _extract_text_from_url(url2)
        if text2.startswith("Error:"):
            return jsonify({'error': f'Error with URL 2: {text2}'}), 400

        if not text1.strip() or not text2.strip():
                return jsonify({'error': 'Could not extract text from one or both URLs.'}), 400

        comparison = _call_gemini_comparison(text1, text2)

        if comparison.startswith("Error:"):
            return jsonify({'error': comparison}), 500

        return jsonify({'comparison': comparison})

    except Exception as e:
        app.logger.error(f"Error in /compare-urls: {e}")
        return jsonify({'error': f'An internal server error occurred: {str(e)}'}), 500

# --- CORS Pre-flight Response Helper ---
def _build_cors_preflight_response():
    """Builds a response for a CORS pre-flight OPTIONS request."""
    response = jsonify({'message': 'CORS pre-flight successful'})
    response.headers.add("Access-Control-Allow-Origin", "*")
    response.headers.add("Access-Control-Allow-Headers", "Content-Type,Authorization")
    response.headers.add("Access-Control-Allow-Methods", "GET,POST,OPTIONS")
    return response

if __name__ == '__main__':
    app.run(debug=True, port=5000)

