# OpenAI Function Calling Agent with Groq

A **native OpenAI function calling agent** built with TypeScript that automatically understands user requests and calls appropriate functions. Uses Groq's fast LLM inference with OpenAI's function calling API for intelligent tool selection.

## Features

- 🔧 **Native OpenAI Function Calling**: Uses OpenAI's official function calling API
- 🚀 **Groq Integration**: Fast LLM inference through Groq's OpenAI-compatible API  
- 🤖 **Automatic Function Selection**: AI decides which functions to call based on user input
- 🔄 **Multiple Function Calls**: Can call multiple functions in sequence to fulfill complex requests
- 🌤️ **Weather Information**: Get current weather for any city using OpenWeatherMap API
- 😄 **Programming Jokes**: Fetch random programming jokes
- ⚡ **Node.js v16.06+ Compatible**: Simple dependencies, no framework overhead

## How It Works

This implementation uses **OpenAI's function calling** directly:

1. **Function Definitions**: Functions are defined with JSON schemas describing their purpose and parameters
2. **AI Analysis**: Groq LLM analyzes user requests and decides which functions to call
3. **Function Execution**: Selected functions are executed with extracted parameters
4. **Result Integration**: Function results are fed back to the AI for final response generation
5. **Multi-step Reasoning**: Can handle complex requests requiring multiple function calls

### Function Calling Flow

```
User: "What's the weather in Cairo and tell me a programming joke?"

Step 1: AI analyzes request
   ↓
Step 2: AI decides to call get_weather("Cairo")
   ↓
Step 3: Function executes, returns weather data
   ↓
Step 4: AI decides to call get_joke()
   ↓
Step 5: Function executes, returns joke
   ↓
Step 6: AI generates final response combining both results
```

## Architecture

### Components

- **OpenAI SDK v3**: Compatible with Node 16, configured for Groq API
- **Function Definitions**: JSON schemas that describe available tools
- **Function Mapping**: Direct JavaScript function implementations
- **Enhanced Agent**: Handles multiple function calls in sequence
- **Simple Agent**: Basic single function call handling

### Key Advantages

1. **No Framework Overhead**: Direct OpenAI API usage, no LangChain complexity
2. **Fast Execution**: Groq provides sub-second response times
3. **Reliable**: OpenAI's function calling is battle-tested and stable
4. **Simple Debugging**: Clear function call logs and conversation history
5. **Type Safe**: Full TypeScript support with proper error handling

## Requirements

- Node.js v16.06 or higher
- TypeScript
- Groq API key
- OpenWeatherMap API key

## Setup

1. **Clone and install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment variables:**
   - Copy `.env.example` to `.env`
   - Get a Groq API key from [https://console.groq.com/](https://console.groq.com/)
   - Get an OpenWeatherMap API key from [https://openweathermap.org/api](https://openweathermap.org/api)
   - Add your keys to the `.env` file:
     ```
     groq_api=your_groq_api_key_here
     weather_api=your_openweathermap_api_key_here
     ```

3. **Build and run:**
   ```bash
   npm run build
   npm start
   ```
   
   Or for development:
   ```bash
   npm run dev
   ```

## Package Dependencies

The following packages are required and compatible with Node.js v16.06:

### Dependencies
- `axios@^1.5.0` - HTTP client for API requests
- `dotenv@^16.6.1` - Environment variable loader
- `groq-sdk@^0.3.3` - Groq AI SDK for LLM interactions
- `openai@^4.20.0` - OpenAI SDK (for additional AI features if needed)
- `zod@^3.22.0` - TypeScript-first schema validation

### Dev Dependencies
- `@types/node@^16.18.0` - TypeScript types for Node.js v16
- `typescript@^4.9.5` - TypeScript compiler compatible with Node v16

## Installation Commands

```bash
# Install all dependencies
npm install

# Or install manually:
npm install axios@^1.5.0 dotenv@^16.6.1 groq-sdk@^0.3.3 openai@^4.20.0 zod@^3.22.0
npm install -D @types/node@^16.18.0 typescript@^4.9.5
```

## Architecture

### IntelligentAgent Class
The core of the system is the `IntelligentAgent` class which:

1. **analyzeIntent()**: Uses Groq LLM to understand user requests and determine needed tools
2. **executeTools()**: Runs the selected tools with extracted parameters
3. **generateResponse()**: Creates natural language responses based on results
4. **process()**: Orchestrates the entire workflow

### Tool System
Tools are defined as objects with:
- `name`: Unique identifier
- `description`: What the tool does (used by AI for selection)
- `parameters`: Schema for required inputs
- `execute()`: Function that performs the actual work

### Fallback Logic
If AI analysis fails, the system falls back to keyword-based tool selection to ensure reliability.

## Example Output

```
🚀 Starting Intelligent Agent Demo

==================================================
📝 Processing: "What's the weather in Cairo and tell me a programming joke?"

🧠 Analyzing user intent...
💭 Analysis: User wants weather information for Cairo and a programming joke

🔧 Executing get_weather...
✅ get_weather: Weather in Cairo: 28°C, clear sky
� Executing get_joke...
✅ get_joke: Why do programmers prefer dark mode? Because light attracts bugs!

🤖 Generating response...

==================================================
💡 Final Output:
 Here's what I found for you! The weather in Cairo is quite pleasant today at 28°C with clear skies - perfect weather for coding outdoors! And here's a programming joke to brighten your day: "Why do programmers prefer dark mode? Because light attracts bugs!" It's a classic that never gets old among developers. Hope this brings a smile to your face! 😊
==================================================
```
