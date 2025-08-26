import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import axios from 'axios';
import { Configuration, OpenAIApi } from 'openai';
import * as mammoth from 'mammoth';
import * as readline from 'readline';

// Configure OpenAI to use Groq's API
const configuration = new Configuration({
  apiKey: process.env.GROQ_API_KEY!,
  basePath: 'https://api.groq.com/openai/v1',
});
const openai = new OpenAIApi(configuration);

// Interface for document chunks
interface DocumentChunk {
  content: string;
  embedding?: number[];
  source: string;
  chunkIndex: number;
}

// Simple chunking function
function splitIntoChunks(text: string, chunkSize: number = 500, overlap: number = 50): string[] {
  const chunks: string[] = [];
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  
  let currentChunk = '';
  
  for (const sentence of sentences) {
    if (currentChunk.length + sentence.length > chunkSize && currentChunk.length > 0) {
      chunks.push(currentChunk.trim());
      // Add overlap
      const words = currentChunk.split(' ');
      currentChunk = words.slice(-overlap).join(' ') + ' ' + sentence;
    } else {
      currentChunk += sentence + '. ';
    }
  }
  
  if (currentChunk.trim().length > 0) {
    chunks.push(currentChunk.trim());
  }
  
  return chunks;
}

// Get embedding using HuggingFace API with proper model handling
async function getEmbedding(text: string): Promise<number[]> {
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  
  if (!apiKey || apiKey === 'hf_demo') {
    console.log('⚠️  No HuggingFace API key found. Using fallback embeddings.');
    console.log('💡 Get a free API key from: https://huggingface.co/settings/tokens');
    return generateFallbackEmbedding(text);
  }

  // Try multiple models in order of preference
  const models = [
    'sentence-transformers/distilbert-base-nli-mean-tokens'
  ];
  
  console.log(`🧮 Getting embedding for text (${text.length} chars)...`);

  for (const model of models) {
    try {
      console.log(`🔄 Trying model: ${model}`);
      
      // Clean and prepare the text
      const cleanText = text.substring(0, 512).trim();
      
      const response = await axios.post(
        `https://api-inference.huggingface.co/models/${model}`,
        {
          inputs: cleanText // Single string input for the model
        },
        {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 30000,
        }
      );

      console.log('📡 HuggingFace response received');
      console.log('🔍 Response type:', typeof response.data);
      console.log('🔍 Response is array:', Array.isArray(response.data));
      if (Array.isArray(response.data) && response.data.length > 0) {
        console.log('🔍 First element type:', typeof response.data[0]);
        console.log('🔍 First element is array:', Array.isArray(response.data[0]));
      }

      // Handle the response
      let embedding: number[] = [];
      
      if (Array.isArray(response.data)) {
        // Format: [embedding] or [[embedding]]
        if (Array.isArray(response.data[0])) {
          embedding = response.data[0];
        } else {
          embedding = response.data;
        }
      } else if (response.data && typeof response.data === 'object') {
        // Handle other possible response formats
        if (response.data.embeddings) {
          embedding = response.data.embeddings;
        } else if (response.data.vector) {
          embedding = response.data.vector;
        }
      }

      if (embedding.length > 0 && typeof embedding[0] === 'number') {
        console.log(`✅ Got embedding from HuggingFace (${model}), dimension: ${embedding.length}`);
        return embedding;
      } else {
        throw new Error(`Invalid embedding format from ${model}`);
      }

    } catch (error: any) {
      console.log(`❌ Failed with ${model}:`, error.response?.data?.error || error.message);
      
      if (error.response?.status === 403) {
        console.error('❌ API key invalid or insufficient permissions');
        console.log('💡 Check your API key at: https://huggingface.co/settings/tokens');
        break; // Don't try other models if API key is invalid
      } else if (error.response?.status === 404) {
        console.log(`⚠️  Model ${model} not found, trying next model...`);
        continue;
      } else if (error.response?.status === 429) {
        console.log('⏳ Rate limit exceeded, waiting...');
        await new Promise(resolve => setTimeout(resolve, 2000));
        continue;
      } else if (error.response?.status === 503) {
        console.log('🔄 Model is loading, waiting...');
        await new Promise(resolve => setTimeout(resolve, 5000));
        continue;
      }
      
      // Try next model for other errors
      continue;
    }
  }
  
  console.log('🔄 All HuggingFace models failed, using fallback embedding');
  return generateFallbackEmbedding(text);
}

// Generate sophisticated fallback embedding
function generateFallbackEmbedding(text: string): number[] {
  console.log('✅ Generating enhanced fallback embedding');
  
  // Create a more sophisticated embedding based on text features
  const words = text.toLowerCase().split(/\s+/);
  const chars = text.split('');
  
  // Create seed based on text content
  const textSeed = text.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const wordSeed = words.join('').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  
  const embedding = new Array(384).fill(0).map((_, i) => {
    // Use multiple trigonometric functions for better distribution
    const angle1 = (textSeed + i) * 0.1;
    const angle2 = (wordSeed + i) * 0.07;
    const angle3 = (text.length + i) * 0.03;
    
    return (
      Math.sin(angle1) * 0.4 +
      Math.cos(angle2) * 0.3 +
      Math.sin(angle3 * 2) * 0.2 +
      Math.cos(angle1 * 0.5) * 0.1
    );
  });
  
  // Normalize the embedding
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
  return embedding.map(val => val / (magnitude || 1));
}

// Simple in-memory vector storage
class SimpleVectorStore {
  private chunks: DocumentChunk[] = [];

  async addChunk(chunk: DocumentChunk): Promise<void> {
    this.chunks.push(chunk);
  }

  async search(queryEmbedding: number[], topK: number = 3): Promise<DocumentChunk[]> {
    const similarities = this.chunks.map(chunk => ({
      chunk,
      similarity: this.cosineSimilarity(queryEmbedding, chunk.embedding || [])
    }));

    return similarities
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK)
      .map(item => item.chunk);
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) return 0;
    
    const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0);
    const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
    const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
    
    return dotProduct / (magnitudeA * magnitudeB);
  }

  getChunksCount(): number {
    return this.chunks.length;
  }
}

// Read content from DOCX files
async function readDocxFile(filePath: string): Promise<string> {
  try {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  } catch (error) {
    console.error(`Error reading DOCX file ${filePath}:`, error);
    return '';
  }
}

// Read all files from directory (supports .txt, .md, .docx)
async function readDirectoryFiles(dirPath: string): Promise<Array<{ content: string; filename: string }>> {
  const files: Array<{ content: string; filename: string }> = [];
  
  if (!fs.existsSync(dirPath)) {
    console.error(`Directory ${dirPath} does not exist`);
    return files;
  }

  const fileNames = fs.readdirSync(dirPath);
  
  for (const fileName of fileNames) {
    const filePath = path.join(dirPath, fileName);
    const stat = fs.statSync(filePath);
    
    if (stat.isFile()) {
      let content = '';
      
      try {
        if (fileName.endsWith('.txt') || fileName.endsWith('.md')) {
          // Read text/markdown files
          content = fs.readFileSync(filePath, 'utf-8');
        } else if (fileName.endsWith('.docx')) {
          // Read DOCX files
          console.log(`📄 Reading DOCX: ${fileName}`);
          content = await readDocxFile(filePath);
        } else {
          // Skip unsupported file types
          continue;
        }

        if (content.trim().length > 0) {
          files.push({ content, filename: fileName });
          console.log(`✅ Loaded: ${fileName} (${content.length} characters)`);
        } else {
          console.log(`⚠️  Skipped empty file: ${fileName}`);
        }
      } catch (error) {
        console.error(`❌ Error reading ${fileName}:`, error);
      }
    }
  }
  
  return files;
}

// Main RAG class
class RAGSystem {
  private vectorStore = new SimpleVectorStore();
  private isInitialized = false;

  async initializeFromDirectory(dirPath: string): Promise<void> {
    console.log(`🚀 Initializing RAG system from directory: ${dirPath}`);
    
    // Step 1: Read all files from directory (now async)
    const files = await readDirectoryFiles(dirPath);
    
    if (files.length === 0) {
      console.log('❌ No .txt, .md, or .docx files found in directory');
      return;
    }

    console.log(`📄 Found ${files.length} files`);

    // Step 2: Process each file
    for (const file of files) {
      console.log(`🔄 Processing: ${file.filename}`);
      
      // Split into chunks
      const chunks = splitIntoChunks(file.content);
      console.log(`   Created ${chunks.length} chunks`);

      // Process each chunk
      for (let i = 0; i < chunks.length; i++) {
        const chunk: DocumentChunk = {
          content: chunks[i],
          source: file.filename,
          chunkIndex: i
        };

        // Get embedding
        chunk.embedding = await getEmbedding(chunk.content);
        
        // Add to vector store
        await this.vectorStore.addChunk(chunk);
      }
    }

    this.isInitialized = true;
    console.log(`✅ RAG system initialized with ${this.vectorStore.getChunksCount()} chunks`);
  }

  async query(question: string): Promise<string> {
    if (!this.isInitialized) {
      return 'RAG system not initialized. Please run initializeFromDirectory first.';
    }

    console.log(`🔍 Querying: "${question}"`);

    // Step 1: Get question embedding
    const questionEmbedding = await getEmbedding(question);

    // Step 2: Search for relevant chunks
    const relevantChunks = await this.vectorStore.search(questionEmbedding, 3);

    if (relevantChunks.length === 0) {
      return 'لم أجد معلومات ذات صلة في المستندات المتاحة.';
    }

    // Step 3: Compose context
    const context = relevantChunks
      .map((chunk, i) => `[${chunk.source}] ${chunk.content}`)
      .join('\n\n');

    // Step 4: Generate response
    const prompt = `أنت مساعد ذكي. استخدم السياق التالي للإجابة على السؤال بدقة.
إذا لم تجد الإجابة في السياق، قل أنك لا تعرف.

السياق: 
${context}

السؤال: ${question}

الإجابة:`;

    try {
      const response = await openai.createChatCompletion({
        model: 'llama3-8b-8192',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
      });

      return response.data.choices[0].message?.content || 'لم أتمكن من توليد إجابة.';
    } catch (error) {
      console.error('Error generating response:', error);
      return 'حدث خطأ أثناء توليد الإجابة.';
    }
  }
}

// Interactive chat interface
async function createChatInterface() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  // Helper function to ask questions
  const askQuestion = (prompt: string): Promise<string> => {
    return new Promise((resolve) => {
      rl.question(prompt, (answer: string) => {
        resolve(answer);
      });
    });
  };

  console.log('🤖 مرحباً! أنا مساعد ذكي يمكنني الإجابة على أسئلتك من المستندات المتاحة.');
  console.log('💡 اكتب سؤالك، أو اكتب "خروج" أو "exit" للإنهاء.\n');

  // Initialize RAG system
  const rag = new RAGSystem();
  console.log('🚀 جاري تحضير النظام...');
  await rag.initializeFromDirectory('./docs');
  console.log('✅ النظام جاهز! يمكنك الآن طرح أسئلتك.\n');

  // Chat loop
  while (true) {
    try {
      const question = await askQuestion('❓ سؤالك: ');
      
      // Check for exit commands
      if (question.toLowerCase().trim() === 'exit' || 
          question.toLowerCase().trim() === 'خروج' || 
          question.toLowerCase().trim() === 'quit' ||
          question.trim() === '') {
        console.log('👋 شكراً لاستخدام المساعد الذكي. وداعاً!');
        break;
      }

      console.log('\n🔍 جاري البحث عن الإجابة...');
      const answer = await rag.query(question);
      
      console.log('\n' + '='.repeat(60));
      console.log(`📝 الإجابة: ${answer}`);
      console.log('='.repeat(60) + '\n');
      
    } catch (error) {
      console.error('❌ حدث خطأ:', error);
      console.log('🔄 حاول مرة أخرى.\n');
    }
  }

  rl.close();
}

// Example usage
async function main() {
  // Start interactive chat
  await createChatInterface();
}

// Run if this file is executed directly
if (require.main === module) {
  main().catch(console.error);
}

export { RAGSystem };
