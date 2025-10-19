# Backend

FastAPI backend for the Mind Map AI application with multi-LLM support.

## Setup

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Configure environment variables:**
   Create a `.env` file in the Backend directory:
   ```env
   LLM_PROVIDER=gemini
   GEMINI_API_KEY=your_api_key_here
   OPENAI_API_KEY=your_openai_key_here
   ```

3. **Start the server:**
   ```bash
   uvicorn main:app --reload
   ```

   The API will be available at `http://127.0.0.1:8000`

4. **View API documentation:**
   Open your browser to `http://127.0.0.1:8000/docs`

## Environment Variables

- `LLM_PROVIDER` - Choose between `gemini` or `openai`
- `GEMINI_API_KEY` - Your Google Gemini API key
- `OPENAI_API_KEY` - Your OpenAI API key

## Tech Stack

- FastAPI
- Python 3.8+
- Google Gemini API (gemini-2.0-flash-exp)
- OpenAI API (gpt-4o-mini)
- JSON file storage

## Architecture

- `main.py` - FastAPI application with all API endpoints
- `llm_provider.py` - Abstraction layer for LLM providers
- `gemini_service.py` - Google Gemini integration
- `chatgpt_service.py` - OpenAI integration
- `data/` - User data storage (JSON files)
