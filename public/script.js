// Client-side JavaScript for Revolt Motors Voice Assistant
class VoiceAssistant {
  constructor() {
    this.socket = io();
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.isRecording = false;
    this.isSessionActive = false;
    this.audioContext = null;
    this.audioQueue = [];
    this.isPlaying = false;

    this.initializeElements();
    this.initializeSocketEvents();
    this.initializeEventListeners();
  }

  initializeElements() {
    this.startBtn = document.getElementById('startBtn');
    this.stopBtn = document.getElementById('stopBtn');
    this.helpBtn = document.getElementById('helpBtn');
    this.status = document.getElementById('status');
    this.responseAudio = document.getElementById('responseAudio');
    this.textInput = document.getElementById('textInput');
    this.sendTextBtn = document.getElementById('sendTextBtn');
    this.helpModal = document.getElementById('helpModal');
    this.closeModal = document.querySelector('.close');
  }

  initializeSocketEvents() {
    this.socket.on('connect', () => {
      console.log('Connected to server');
      this.updateStatus('Connected to server');
    });

    this.socket.on('session-started', () => {
      this.isSessionActive = true;
      this.updateStatus('Session started - Ready to speak', '');
      this.startBtn.disabled = true;
      this.stopBtn.disabled = false;
      this.speakMessage("Session started. Ready to help you with Revolt Motors questions.");
    });

    this.socket.on('session-ended', () => {
      this.isSessionActive = false;
      this.updateStatus('Session ended');
      this.startBtn.disabled = false;
      this.stopBtn.disabled = true;
      this.stopRecording();
      this.speakMessage("Session ended. Thank you for using Revolt Motors assistant.");
    });

    this.socket.on('audio-response', (audioData) => {
      this.playAudioResponse(audioData);
    });

    this.socket.on('text-response', (text) => {
      this.displayTextResponse(text);
      // Also speak the AI response
      this.speakMessage(text);
    });

    this.socket.on('processing-status', (message) => {
      this.updateStatus(message, 'processing');
    });

    this.socket.on('ready-status', (message) => {
      this.updateStatus(message, 'ready');
    });

    this.socket.on('speak-message', (message) => {
      this.speakMessage(message);
    });

    this.socket.on('error', (error) => {
      console.error('Server error:', error);
      this.updateStatus(`Error: ${error}`, 'error');
    });

    this.socket.on('disconnect', () => {
      this.updateStatus('Disconnected from server');
      this.isSessionActive = false;
    });
  }

  initializeEventListeners() {
    this.startBtn.addEventListener('click', () => this.startSession());
    this.stopBtn.addEventListener('click', () => this.endSession());
    this.helpBtn.addEventListener('click', () => this.showHelp());
    this.closeModal.addEventListener('click', () => this.hideHelp());
    this.sendTextBtn.addEventListener('click', () => this.sendTextInput());
    this.textInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.sendTextInput();
    });

    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
      if (e.target === this.helpModal) {
        this.hideHelp();
      }
    });
  }

  async startSession() {
    try {
      this.updateStatus('Starting session...');
      
      // Request microphone permission
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 16000
        } 
      });

      // Initialize audio context for playback
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();

      // Start recording
      this.startRecording(stream);
      
      // Start session on server
      this.socket.emit('start-session');

    } catch (error) {
      console.error('Error starting session:', error);
      this.updateStatus('Error: Could not access microphone');
    }
  }

  startRecording(stream) {
    this.mediaRecorder = new MediaRecorder(stream, {
      mimeType: 'audio/webm;codecs=opus',
      audioBitsPerSecond: 16000
    });

    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        this.audioChunks.push(event.data);
        
        // Convert to array buffer and send to server
        event.data.arrayBuffer().then(buffer => {
          if (this.isSessionActive) {
            this.socket.emit('audio-chunk', new Uint8Array(buffer));
          }
        });
      }
    };

    this.mediaRecorder.onstart = () => {
      this.isRecording = true;
      this.updateStatus('Recording... Speak now', 'recording');
    };

    this.mediaRecorder.onstop = () => {
      this.isRecording = false;
      this.audioChunks = [];
    };

    // Start recording with larger chunks for better processing
    this.mediaRecorder.start(500); // 500ms chunks
  }

  stopRecording() {
    if (this.mediaRecorder && this.isRecording) {
      this.mediaRecorder.stop();
      this.mediaRecorder.stream.getTracks().forEach(track => track.stop());
    }
  }

  endSession() {
    this.stopRecording();
    this.socket.emit('end-session');
  }

  async playAudioResponse(audioData) {
    try {
      // Convert base64 to array buffer
      const binaryString = atob(audioData);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      // Decode audio
      const audioBuffer = await this.audioContext.decodeAudioData(bytes.buffer);
      
      // Create audio source and play
      const source = this.audioContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(this.audioContext.destination);
      
      // Stop any currently playing audio for interruption handling
      if (this.isPlaying) {
        this.audioQueue.forEach(s => {
          try {
            s.stop();
          } catch (e) {
            // Ignore errors from already stopped sources
          }
        });
        this.audioQueue = [];
        this.updateStatus('Interrupted - Processing new input...');
      }
      
      this.audioQueue.push(source);
      this.isPlaying = true;
      this.updateStatus('Playing response...', 'playing');
      
      source.onended = () => {
        this.audioQueue = this.audioQueue.filter(s => s !== source);
        if (this.audioQueue.length === 0) {
          this.isPlaying = false;
          if (this.isSessionActive) {
            this.updateStatus('Ready to speak');
          }
        }
      };
      
      source.start(0);
      
    } catch (error) {
      console.error('Error playing audio response:', error);
      this.updateStatus('Error playing audio response');
    }
  }

  displayTextResponse(text) {
    // Create a temporary display for the text response
    const responseDiv = document.createElement('div');
    responseDiv.className = 'text-response';
    responseDiv.textContent = text;
    responseDiv.style.cssText = `
      background: #e3f2fd;
      padding: 10px;
      margin: 10px 0;
      border-radius: 5px;
      border-left: 4px solid #2196f3;
      font-size: 14px;
      line-height: 1.4;
    `;
    
    // Insert after status
    this.status.parentNode.insertBefore(responseDiv, this.status.nextSibling);
    
    // Remove after 10 seconds
    setTimeout(() => {
      if (responseDiv.parentNode) {
        responseDiv.parentNode.removeChild(responseDiv);
      }
    }, 10000);
  }

  sendTextInput() {
    const text = this.textInput.value.trim();
    if (text && this.isSessionActive) {
      this.socket.emit('text-input', text);
      this.textInput.value = '';
      this.updateStatus('Processing text input...');
    } else if (!this.isSessionActive) {
      this.updateStatus('Please start a session first');
    }
  }

  showHelp() {
    this.helpModal.style.display = 'block';
  }

  hideHelp() {
    this.helpModal.style.display = 'none';
  }

  speakMessage(message) {
    // Use Web Speech API for text-to-speech
    if ('speechSynthesis' in window) {
      // Stop any currently speaking
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(message);
      utterance.rate = 0.9; // Slightly slower for better clarity
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      
      // Try to use a female voice if available
      const voices = speechSynthesis.getVoices();
      const femaleVoice = voices.find(voice => 
        voice.name.includes('female') || 
        voice.name.includes('Female') ||
        voice.name.includes('Samantha') ||
        voice.name.includes('Google UK English Female')
      );
      
      if (femaleVoice) {
        utterance.voice = femaleVoice;
      }
      
      utterance.onstart = () => {
        console.log('Speaking:', message);
      };
      
      utterance.onend = () => {
        console.log('Finished speaking:', message);
      };
      
      utterance.onerror = (event) => {
        console.error('Speech synthesis error:', event);
      };
      
      window.speechSynthesis.speak(utterance);
    } else {
      console.warn('Speech synthesis not supported');
    }
  }

  updateStatus(message, className = '') {
    this.status.textContent = message;
    this.status.className = `status ${className}`;
    console.log('Status:', message);
  }
}

// Initialize the voice assistant when the page loads
document.addEventListener('DOMContentLoaded', () => {
  new VoiceAssistant();
});
