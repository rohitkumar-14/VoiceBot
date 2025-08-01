# Revolt Motors Voice Assistant

A real-time, multilingual conversational voice interface for Revolt Motors using Google's Gemini Live API. This application provides an interactive voice chat experience similar to the Revolt Motors chatbot at https://live.revoltmotors.com.

## 🚀 Features

### Core Features
- **Real-time Voice Chat**: Use Google's Gemini Live API for natural voice conversations
- **Multilingual Support**: Auto-detect and support multiple languages during voice interaction
- **Interruption Handling**: Interrupt the AI mid-response for natural conversation flow
- **Low Latency**: Optimized for 1-2 second response times
- **Text Fallback**: Type questions when voice is not available

### Technical Features
- **Server-to-Server Architecture**: Properly configured for Gemini Live API requirements
- **WebSocket Streaming**: Real-time audio streaming between client and server
- **Audio Processing**: High-quality audio recording and playback
- **Session Management**: Proper session handling and cleanup

## 🛠️ Tech Stack

- **Backend**: Node.js + Express
- **Frontend**: HTML5 + CSS3 + Vanilla JavaScript
- **Real-time Communication**: Socket.io
- **AI Service**: Google Gemini Live API
- **Audio Processing**: Web Audio API + MediaRecorder API

## 📋 Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Google Gemini API key
- Modern web browser with microphone support

## 🔧 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd voicebot
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create a `.env` file in the root directory:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   PORT=3000
   NODE_ENV=development
   ```

4. **Get Gemini API Key**
   - Visit [Google AI Studio](https://aistudio.google.com/)
   - Create a new project
   - Enable the Gemini API
   - Generate an API key
   - Add the key to your `.env` file

## 🚀 Running the Application

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

The application will be available at `http://localhost:3000`

## 🎯 Usage

### Voice Chat
1. Click **"Start Speaking"** to begin a voice session
2. Allow microphone access when prompted
3. Speak your question about Revolt Motors
4. Listen to the AI response
5. You can interrupt the AI by speaking while it's responding
6. Click **"Stop"** to end the session

### Text Chat
1. Start a session using voice or click **"Start Speaking"**
2. Type your question in the text input field
3. Press Enter or click **"Send"**
4. Receive both text and audio responses

### Example Questions
- "Tell me about the Revolt RV400"
- "What are the charging options for Revolt bikes?"
- "Where can I find Revolt service centers?"
- "What's the price of the RV300?"
- "How do I book a test ride?"

## 🔧 Configuration

### Gemini Live API Models
The application uses different models based on the environment:

- **Development**: `gemini-2.0-flash-live-001` (for testing)
- **Production**: `gemini-2.5-flash-preview-native-audio-dialog` (for production)

### System Prompt
The AI is configured with a specific system prompt for Revolt Motors:
```
"You are an AI assistant for Revolt Motors. Answer only questions related to Revolt Motors products, services, bikes, specifications, pricing, service centers, and booking. If asked unrelated questions, politely redirect the user to contact customer care. Keep responses concise and conversational."
```

## 🏗️ Architecture

### Backend (server.js)
- Express server with Socket.io for real-time communication
- Gemini Live API integration
- Session management for multiple users
- Audio processing and streaming

### Frontend (public/)
- **index.html**: Clean, responsive UI
- **script.js**: Voice assistant class with real-time audio handling
- **styles.css**: Modern, accessible styling

### Data Flow
1. User speaks → Browser records audio
2. Audio chunks sent via WebSocket to server
3. Server processes with Gemini Live API
4. AI response (audio + text) sent back to client
5. Client plays audio and displays text

## 🔒 Security Considerations

- API keys are stored in environment variables
- CORS is configured for development
- Input validation on both client and server
- Session cleanup on disconnect

## 🐛 Troubleshooting

### Common Issues

**Microphone Access Denied**
- Ensure your browser supports microphone access
- Check browser permissions
- Try refreshing the page

**API Key Errors**
- Verify your Gemini API key is correct
- Ensure the API is enabled in Google AI Studio
- Check your API quota and billing

**Audio Not Playing**
- Check browser audio permissions
- Ensure Web Audio API is supported
- Try a different browser

**Connection Issues**
- Check if the server is running
- Verify WebSocket connection
- Check browser console for errors

## 📝 Development Notes

### Testing
- Use `gemini-2.0-flash-live-001` for development to avoid rate limits
- Test with different browsers and devices
- Verify multilingual support

### Performance Optimization
- Audio chunks are sent every 100ms for real-time experience
- Audio context is reused for efficient playback
- Sessions are properly cleaned up to prevent memory leaks

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- Google Gemini Live API for voice capabilities
- Revolt Motors for the inspiration
- Socket.io for real-time communication
- Web Audio API for audio processing 