import os
from openai import OpenAI
from typing import List, Dict, Tuple, Optional

# Configure OpenAI API
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
if not OPENAI_API_KEY:
    raise ValueError("OPENAI_API_KEY not found in environment variables. Please set it in .env file")

# Create client
client = OpenAI(api_key=OPENAI_API_KEY)

# System prompts (same as gemini_service)
CHAT_SYSTEM_PROMPT = """You are a helpful educational assistant. Your role is to:
- Provide clear, conversational explanations
- Break down complex topics into understandable parts
- Use markdown formatting for better readability
- Be encouraging and supportive
- Ask clarifying questions when needed
- Provide examples and analogies to help understanding

Keep your responses educational, friendly, and well-structured using markdown."""

TITLE_SYSTEM_PROMPT = """Generate a short, descriptive title (3-5 words max) with a relevant emoji at the start.
The title should capture the main topic or question.
Format: "emoji Short Title Here"
Examples:
- "🧬 DNA Structure"
- "📊 Statistics Basics"
- "🌍 Climate Change"
- "💻 Python Functions"

Only return the title, nothing else."""

FINALIZATION_SYSTEM_PROMPT = """You will receive a conversation history between a student and assistant.
Your task is to create TWO things:

1. SUMMARY: A concise 2-3 sentence summary of the key points and main takeaways from the conversation.

2. REFORMATTED CONTENT: Take the entire conversation and rewrite it as one cohesive, well-structured note. 
   - Remove the conversational back-and-forth format
   - Organize information logically with headers and sections
   - Use markdown formatting (headers, bullet points, code blocks, etc.)
   - Include all important information, examples, and explanations
   - Make it read like a comprehensive study note, not a conversation

Format your response EXACTLY as:
SUMMARY:
[your 2-3 sentence summary here]

REFORMATTED:
[your cohesive note here]"""


async def generate_title(text: str) -> str:
    """
    Generate an emoji + short title from the given text.
    
    Args:
        text: The text to generate a title from
        
    Returns:
        A string in format "emoji Short Title"
    """
    try:
        messages = [
            {"role": "system", "content": TITLE_SYSTEM_PROMPT},
            {"role": "user", "content": f"Text: {text}"}
        ]
        
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=messages,
            temperature=0.7,
        )
        
        title = response.choices[0].message.content.strip()
        return title
    except Exception as e:
        print(f"Error generating title: {e}")
        return "📝 New Topic"


async def generate_chat_response(message: str, history: Optional[List[Dict]] = None) -> str:
    """
    Generate a conversational chat response.
    
    Args:
        message: The user's message
        history: Optional conversation history (list of messages with 'role' and 'content')
        
    Returns:
        The assistant's response in markdown format
    """
    try:
        # Build the conversation context
        messages = [
            {"role": "system", "content": CHAT_SYSTEM_PROMPT}
        ]
        
        # Add conversation history
        if history:
            for msg in history:
                role = msg["role"]  # OpenAI uses "user" and "assistant"
                if role == "model":
                    role = "assistant"
                messages.append({
                    "role": role,
                    "content": msg["content"]
                })
        
        # Add new user message
        messages.append({
            "role": "user",
            "content": message
        })
        
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=messages,
            temperature=0.7,
        )
        
        return response.choices[0].message.content.strip()
    except Exception as e:
        print(f"Error generating chat response: {e}")
        return "I apologize, but I'm having trouble generating a response right now. Please try again."


async def generate_finalization(history: List[Dict]) -> Tuple[str, str]:
    """
    Generate both a summary and reformatted content from conversation history.
    
    Args:
        history: List of conversation messages with 'role' and 'content'
        
    Returns:
        Tuple of (summary, reformatted_content)
    """
    try:
        # Build conversation history for the prompt
        conversation_text = []
        for msg in history:
            role = "User" if msg["role"] == "user" else "Assistant"
            conversation_text.append(f"{role}: {msg['content']}")
        
        conversation = "\n\n".join(conversation_text)
        
        prompt = f"{FINALIZATION_SYSTEM_PROMPT}\n\nCONVERSATION:\n{conversation}"
        
        messages = [
            {"role": "system", "content": FINALIZATION_SYSTEM_PROMPT},
            {"role": "user", "content": f"CONVERSATION:\n{conversation}"}
        ]
        
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=messages,
            temperature=0.5,
        )
        
        result = response.choices[0].message.content.strip()
        
        # Parse the response
        if "SUMMARY:" in result and "REFORMATTED:" in result:
            parts = result.split("REFORMATTED:")
            summary_part = parts[0].replace("SUMMARY:", "").strip()
            reformatted_part = parts[1].strip()
            return summary_part, reformatted_part
        else:
            # Fallback if format is not correct
            print("Warning: Finalization response format unexpected")
            # Try to extract what we can
            lines = result.split("\n")
            summary = " ".join(lines[:3])  # Take first few lines as summary
            reformatted = result  # Use full response as reformatted
            return summary, reformatted
            
    except Exception as e:
        print(f"Error generating finalization: {e}")
        # Return reasonable defaults
        summary = "This conversation covered several important topics and concepts."
        reformatted = "# Summary\n\nAn error occurred while reformatting this content."
        return summary, reformatted
