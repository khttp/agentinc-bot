import 'dotenv/config';
import axios from 'axios';
import { Configuration, OpenAIApi } from 'openai';
import * as readline from 'readline';

// Configure OpenAI to use Groq's API
const configuration = new Configuration({
  apiKey: process.env.GROQ_API_KEY!,
  basePath: 'https://api.groq.com/openai/v1',
});
const openai = new OpenAIApi(configuration);

// Tool implementations
async function getWeather(city: string): Promise<string> {
  try {
    const res = await axios.get(
      `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${process.env.WEATHER_API_KEY}&units=metric`
    );
    const { name, main, weather } = res.data;
    return `Weather in ${name}: ${main.temp}°C, ${weather[0].description}`;
  } catch (error) {
    return `Error getting weather for ${city}: ${error}`;
  }
}

async function getJoke(): Promise<string> {
  try {
    const res = await axios.get('https://v2.jokeapi.dev/joke/Programming?type=single');
    return res.data.joke;
  } catch (error) {
    return `Error getting joke: ${error}`;
  }
}

// Function definitions for OpenAI function calling
const functions = [
  {
    name: 'get_weather',
    description: 'Get current weather for a specified city',
    parameters: {
      type: 'object',
      properties: {
        city: {
          type: 'string',
          description: 'The city name to get weather for',
        },
      },
      required: ['city'],
    },
  },
  {
    name: 'get_joke',
    description: 'Get a random programming joke',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
];

// Function execution mapping
const functionMap: { [key: string]: (...args: any[]) => Promise<string> } = {
  get_weather: getWeather,
  get_joke: getJoke,
};

// Enhanced agent that can handle multiple function calls
async function runEnhancedAgent(userMessage: string, conversationHistory: any[]): Promise<{ response: string, updatedHistory: any[] }> {
  try {
    // Add the new user message to the conversation history
    const updatedHistory = [...conversationHistory, {
      role: 'user',
      content: userMessage,
    }];

    let maxIterations = 5;
    let iteration = 0;

    while (iteration < maxIterations) {
      iteration++;

      const response = await openai.createChatCompletion({
        model: 'llama3-8b-8192',
        messages: updatedHistory,
        functions: functions,
        function_call: 'auto',
        temperature: 0.7,
      });

      const message = response.data.choices[0].message!;
      updatedHistory.push(message);

      // If there's a function call, execute it
      if (message.function_call) {
        const functionName = message.function_call.name;
        const functionArgs = JSON.parse(message.function_call.arguments || '{}');
        
        if (functionName && functionMap[functionName]) {
          const functionImplementation = functionMap[functionName];
          const result = await functionImplementation(functionArgs.city || '');
          
          // Add function result to conversation
          updatedHistory.push({
            role: 'function',
            name: functionName,
            content: result,
          });
        }
      } else {
        // No more function calls, we have the final answer
        return { 
          response: message.content || 'No response generated',
          updatedHistory: updatedHistory
        };
      }
    }

    return { 
      response: 'Maximum iterations reached',
      updatedHistory: updatedHistory
    };

  } catch (error) {
    console.error('❌ Error:', error);
    return { 
      response: `Error processing request: ${error}`,
      updatedHistory: conversationHistory
    };
  }
}

// Interactive chat interface
function createChatInterface() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log('🚀 AI Assistant Chat\n');
  console.log('💡 I can help with:');
  console.log('   🌤️  Weather information');
  console.log('   😄  Programming jokes');
  console.log('   💬  General conversation');
  console.log('\n� Type "exit" to quit\n');
  console.log('=' .repeat(30));

  return rl;
}

// Function to handle user input and generate response
async function handleUserInput(userInput: string, conversationHistory: any[]): Promise<{ response: string, updatedHistory: any[] }> {
  // Check for exit commands
  if (['exit', 'quit', 'bye'].includes(userInput.toLowerCase().trim())) {
    return { 
      response: 'CHAT_EXIT',
      updatedHistory: conversationHistory
    };
  }

  try {
    return await runEnhancedAgent(userInput, conversationHistory);
  } catch (error) {
    return { 
      response: `❌ Sorry, I encountered an error: ${error}`,
      updatedHistory: conversationHistory
    };
  }
}

// Main chat loop
async function startChat() {
  const rl = createChatInterface();
  
  // Initialize conversation history with system message
  let conversationHistory: any[] = [
    {
      role: 'system',
      content: 'You are a helpful AI assistant with access to weather information and programming jokes. You can have natural conversations and use your available functions when appropriate. Be friendly, conversational, and helpful. When you use functions, integrate the results naturally into your response. Remember previous parts of our conversation and refer to them when relevant.',
    }
  ];

  const askQuestion = () => {
    rl.question('\n💬 You: ', async (userInput) => {
      if (!userInput.trim()) {
        console.log('🤔 Please enter a question or message.');
        askQuestion();
        return;
      }

      console.log('\n🤖 Assistant: Processing your request...\n');
      
      const result = await handleUserInput(userInput, conversationHistory);
      
      if (result.response === 'CHAT_EXIT') {
        console.log('\n� Goodbye! Thanks for chatting with me!');
        console.log('🌟 Have a great day!');
        rl.close();
        return;
      }

      // Update conversation history
      conversationHistory = result.updatedHistory;

      console.log('\n🤖 Assistant:', result.response);
      console.log('\n' + '-'.repeat(50));
      
      // Continue the conversation
      askQuestion();
    });
  };

  askQuestion();
}

// Start the interactive chat
startChat().catch(console.error);
