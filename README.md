# Mind Map AI

An AI-powered mind mapping application that helps you explore and organize ideas through interactive conversations with LLMs. Create hierarchical knowledge maps by chatting with AI, highlighting insights, and branching into deeper topics.

## 🌟 Features

- **AI-Powered Conversations**: Chat with Google Gemini or OpenAI to explore topics
- **Visual Mind Mapping**: Automatically arranged blocks with connecting arrows
- **Hierarchical Knowledge**: Create child blocks from highlighted text
- **Markdown Support**: Rich text formatting in all responses
- **Multiple Maps**: Organize different topics in separate maps
- **Smart Finalization**: Get summaries and reformatted notes from conversations
- **Drag & Reposition**: Organize your mind map layout
- **Modern UI**: Glassy material design with smooth animations

## 📸 Screenshots

![Mind Map Interface](assets/screenshot1.png)
*Create and organize ideas in an intuitive mind map layout*

![AI Conversation](assets/screenshot2.png)
*Chat with AI and branch into related topics*

## 🚀 Quick Start

### Prerequisites

- Python 3.8+
- Node.js 16+
- API key for Google Gemini or OpenAI

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd Backend
   ```

2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

3. Create a `.env` file with your API keys:
   ```env
   LLM_PROVIDER=gemini
   GEMINI_API_KEY=your_api_key_here
   OPENAI_API_KEY=your_openai_key_here
   ```

4. Start the server:
   ```bash
   uvicorn main:app --reload
   ```

   The API will be available at `http://127.0.0.1:8000`

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd Frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file:
   ```env
   VITE_API_BASE_URL=http://127.0.0.1:8000
   VITE_USER_ID=user_123
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

   Open your browser to the provided URL (usually `http://localhost:5173`)

## 🎯 How to Use

1. **Create a Map**: Start by typing a topic in the initial search box
2. **Chat with AI**: Continue the conversation by hovering over the active block
3. **Finalize**: Press `Esc` or click the ✓ button when done
4. **Branch Out**: Highlight text in finalized blocks to create child topics
5. **Organize**: Drag blocks to rearrange your mind map
6. **Manage**: Access all your maps through the menu icon

### Keyboard Shortcuts

- `Enter` - Send message
- `Esc` - Finalize active block
- `Ctrl/Cmd + N` - Create new map

## 🛠️ Tech Stack

**Frontend:**
- React + TypeScript
- Vite
- Tailwind CSS
- Shadcn/UI Components
- React Markdown

**Backend:**
- FastAPI
- Google Gemini API
- OpenAI API
- JSON file storage

## 📝 API Configuration

The backend supports multiple LLM providers. Switch between them by updating the `LLM_PROVIDER` variable in your `.env` file:

- `gemini` - Google Gemini (gemini-2.0-flash-exp)
- `openai` - OpenAI (gpt-4o-mini)

### Getting API Keys

**Google Gemini**: https://makersuite.google.com/app/apikey  
**OpenAI**: https://platform.openai.com/api-keys

## 📂 Project Structure

```
├── Backend/
│   ├── main.py              # FastAPI application
│   ├── llm_provider.py      # LLM abstraction layer
│   ├── gemini_service.py    # Google Gemini integration
│   ├── chatgpt_service.py   # OpenAI integration
│   ├── requirements.txt     # Python dependencies
│   └── data/                # User data storage
│
├── Frontend/
│   ├── src/
│   │   ├── App.tsx          # Main application
│   │   ├── components/      # React components
│   │   └── services/        # API client
│   ├── package.json         # Node dependencies
│   └── vite.config.ts       # Vite configuration
│
└── assets/                  # Screenshots and images
```

## 🔒 Security Notes

- Never commit `.env` files to version control
- Keep your API keys private
- For production, use proper secret management
- Configure CORS appropriately for your domain

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🤝 Contributing

This project was created for HackTX 2025. Feel free to fork and enhance it!

---

Built with ❤️ using AI and modern web technologies