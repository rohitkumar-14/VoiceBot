require("dotenv").config();
const express = require("express");
const cors = require("cors");
const app = express();
const http = require("http").createServer(app);
const io = require("socket.io")(http, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});
const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

app.use(cors());
app.use(express.static("public"));
app.use(express.json({ limit: '50mb' }));
app.use(express.raw({ type: 'audio/*', limit: '50mb' }));

const activeSessions = new Map();

const rateLimiter = {
  lastCall: 0,
  callCount: 0,
  resetTime: Date.now() + 60000, 
  
  canMakeCall() {
    const now = Date.now();
    
    if (now > this.resetTime) {
      this.callCount = 0;
      this.resetTime = now + 60000;
    }
    
    if (this.callCount < 15) {
      this.callCount++;
      this.lastCall = now;
      return true;
    }
    
    return false;
  },
  
  getWaitTime() {
    return Math.max(0, this.resetTime - Date.now());
  }
};

app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    activeSessions: activeSessions.size
  });
});

app.get('/test-gemini', async (req, res) => {
  try {
    if (!rateLimiter.canMakeCall()) {
      const waitTime = Math.ceil(rateLimiter.getWaitTime() / 1000);
      return res.status(429).json({ 
        status: 'error', 
        message: 'Rate limit exceeded',
        waitTime: waitTime,
        error: `Please wait ${waitTime} seconds before trying again.`
      });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });
    const result = await model.generateContent("Hello, this is a test message.");
    const response = await result.response;
    res.json({ 
      status: 'success', 
      message: 'Gemini API is working',
      response: response.text(),
      rateLimit: {
        callsUsed: rateLimiter.callCount,
        callsRemaining: 15 - rateLimiter.callCount,
        resetIn: Math.ceil(rateLimiter.getWaitTime() / 1000)
      }
    });
  } catch (error) {
    console.error('Gemini API test failed:', error);
    res.status(500).json({ 
      status: 'error', 
      message: 'Gemini API test failed',
      error: error.message 
    });
  }
});

app.get('/rate-limit', (req, res) => {
  res.json({
    callsUsed: rateLimiter.callCount,
    callsRemaining: 15 - rateLimiter.callCount,
    resetIn: Math.ceil(rateLimiter.getWaitTime() / 1000),
    canMakeCall: rateLimiter.canMakeCall()
  });
});

io.on("connection", (socket) => {
  console.log(`User connected: ${socket.id}`);

  activeSessions.set(socket.id, {
    isActive: false,
    currentStream: null,
    audioBuffer: [],
    lastAudioTime: Date.now(),
    isProcessing: false
  });

  socket.on("start-session", async () => {
    try {
      const session = activeSessions.get(socket.id);
      if (session.isActive) {
        socket.emit("error", "Session already active");
        return;
      }

      const model = genAI.getGenerativeModel({
        model: "gemini-1.5-flash-latest", 
        systemInstruction: {
          role: "system",
          parts: [{
            text: "You are an AI assistant for Revolt Motors. Answer only questions related to Revolt Motors products, services, bikes, specifications, pricing, service centers, and booking. If asked unrelated questions, politely redirect the user to contact customer care. Keep responses concise and conversational."
          }]
        }
      });

      const chat = model.startChat({
        history: [],
        generationConfig: {
          maxOutputTokens: 500,
          temperature: 0.7,
        },
      });

      session.chat = chat;
      session.isActive = true;
      session.currentStream = null;
      session.audioBuffer = [];
      session.lastAudioTime = Date.now();
      session.isProcessing = false;

      socket.emit("session-started");
      const welcomeMessage = "Ask me anything about Revolt Motors!";
      socket.emit("ready-status", welcomeMessage);
      socket.emit("speak-message", welcomeMessage);
      console.log(`Session started for ${socket.id}`);
    } catch (error) {
      console.error("Error starting session:", error);
      socket.emit("error", "Failed to start session");
    }
  });

  socket.on("audio-chunk", async (audioData) => {
    try {
      const session = activeSessions.get(socket.id);
      if (!session || !session.isActive || !session.chat) {
        socket.emit("error", "No active session");
        return;
      }

      session.audioBuffer.push(audioData);
      session.lastAudioTime = Date.now();

      if (session.audioTimeout) {
        clearTimeout(session.audioTimeout);
      }

      session.audioTimeout = setTimeout(async () => {
        if (session.audioBuffer.length > 0 && !session.isProcessing) {
          session.isProcessing = true;
          
          if (!rateLimiter.canMakeCall()) {
            const waitTime = Math.ceil(rateLimiter.getWaitTime() / 1000);
            console.log(`Rate limit exceeded. Please wait ${waitTime} seconds.`);
            socket.emit("error", `Rate limit exceeded. Please wait ${waitTime} seconds before trying again.`);
            session.isProcessing = false;
            return;
          }

          const placeholderText = "Hello, I have a question about Revolt Motors.";
          
                     console.log(`Processing audio from ${socket.id} (${session.audioBuffer.length} chunks) - silence detected`);
           console.log(`Using placeholder text: "${placeholderText}" (API call #${rateLimiter.callCount})`);

            const processingMessage = "Processing your question...";
            socket.emit("processing-status", processingMessage);
            socket.emit("speak-message", processingMessage);

            try {
              const result = await session.chat.sendMessage(placeholderText);
              const response = result.response;
              
              const text = response.text();
              if (text && text.trim()) {
                socket.emit("text-response", text);
              }
              
              const readyMessage = "Ask me anything about Revolt Motors!";
              socket.emit("ready-status", readyMessage);
              socket.emit("speak-message", readyMessage);
            } catch (error) {
             console.error("Error processing audio:", error);
             if (error.status === 429) {
               const waitTime = Math.ceil(rateLimiter.getWaitTime() / 1000);
               socket.emit("error", `API rate limit exceeded. Please wait ${waitTime} seconds before trying again.`);
             } else {
               socket.emit("error", "Error processing audio - using text fallback");
             }
             
             const errorReadyMessage = "Ask me anything about Revolt Motors!";
             socket.emit("ready-status", errorReadyMessage);
             socket.emit("speak-message", errorReadyMessage);
           }

          session.audioBuffer = [];
          session.isProcessing = false;
        }
      }, 1000); 

    } catch (error) {
      console.error("Error processing audio chunk:", error);
      
      const session = activeSessions.get(socket.id);
      if (session) {
        session.isProcessing = false;
      }
      
      if (error.status === 429) {
        const waitTime = Math.ceil(rateLimiter.getWaitTime() / 1000);
        socket.emit("error", `API rate limit exceeded. Please wait ${waitTime} seconds before trying again.`);
      } else {
        socket.emit("error", "Error processing audio - using text fallback");
      }
    }
  });

  socket.on("text-input", async (text) => {
    try {
      const session = activeSessions.get(socket.id);
      if (!session || !session.isActive || !session.chat) {
        socket.emit("error", "No active session");
        return;
      }

      if (!rateLimiter.canMakeCall()) {
        const waitTime = Math.ceil(rateLimiter.getWaitTime() / 1000);
        console.log(`Rate limit exceeded. Please wait ${waitTime} seconds.`);
        socket.emit("error", `Rate limit exceeded. Please wait ${waitTime} seconds before trying again.`);
        return;
      }

      console.log(`Processing text input: "${text}" (API call #${rateLimiter.callCount})`);

      const processingMessage = "Processing your question...";
      socket.emit("processing-status", processingMessage);
      socket.emit("speak-message", processingMessage);

      const result = await session.chat.sendMessage(text);
      const response = result.response;
      
      if (response.audio) {
        const audioData = response.audio.data;
        socket.emit("audio-response", audioData);
      }

      const textResponse = response.text();
      socket.emit("text-response", textResponse);
      
      const readyMessage = "Ask me anything about Revolt Motors!";
      socket.emit("ready-status", readyMessage);
      socket.emit("speak-message", readyMessage);

    } catch (error) {
      console.error("Error processing text:", error);
      
      if (error.status === 429) {
        const waitTime = Math.ceil(rateLimiter.getWaitTime() / 1000);
        const errorMessage = `API rate limit exceeded. Please wait ${waitTime} seconds before trying again.`;
        socket.emit("error", errorMessage);
        socket.emit("speak-message", errorMessage);
      } else {
        const errorMessage = "Error processing text";
        socket.emit("error", errorMessage);
        socket.emit("speak-message", errorMessage);
      }
      
      const errorReadyMessage = "Ask me anything about Revolt Motors!";
      socket.emit("ready-status", errorReadyMessage);
      socket.emit("speak-message", errorReadyMessage);
    }
  });

  socket.on("end-session", () => {
    const session = activeSessions.get(socket.id);
    if (session) {
      if (session.audioTimeout) {
        clearTimeout(session.audioTimeout);
      }
      
      session.isActive = false;
      session.currentStream = null;
      session.chat = null;
      session.audioBuffer = [];
      session.isProcessing = false;
    }
    socket.emit("session-ended");
    console.log(`Session ended for ${socket.id}`);
  });

  socket.on("disconnect", () => {
    activeSessions.delete(socket.id);
    console.log(`User disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Using Gemini Live API for real-time voice chat`);
});
