# 🚀 Quick Start Guide - Revolt Voice Assistant

## ✅ **Your Application is Working!**

The error "Please start a session first" is **normal** - it means the app is working correctly!

## 🎯 **How to Use the Voice Assistant**

### **Step 1: Start the Application**
```bash
npm run dev
```
Then open: http://localhost:3000

### **Step 2: Start a Session**
1. Click **"Start Speaking"** button
2. **Allow microphone access** when prompted
3. Status should show: "Session started - Ready to speak"

### **Step 3: Ask Questions**
**Option A: Voice Chat**
- Speak your question clearly
- Wait for AI response
- You can interrupt by speaking while AI is responding

**Option B: Text Chat**
- Type your question in the text box
- Press Enter or click "Send"

### **Step 4: Example Questions**
- "Tell me about the Revolt RV400"
- "What are the charging options?"
- "Where can I find service centers?"
- "What's the price of RV300?"

### **Step 5: End Session**
- Click **"Stop"** button when done

## 🔧 **Troubleshooting**

### **"Please start a session first" Error**
✅ **This is normal!** You need to click "Start Speaking" first.

### **Microphone Access Denied**
- Check browser permissions
- Try refreshing the page
- Use Chrome/Firefox/Edge (not Safari)

### **Server Not Starting**
- Check if port 3000 is available
- Run: `npm install` first
- Check your `.env` file has the API key

### **API Key Issues**
- Run: `npm run setup` to configure
- Get API key from: https://aistudio.google.com/

## 🎉 **Success Indicators**

✅ **Working correctly when you see:**
- "Connected to server" status
- "Session started - Ready to speak" after clicking Start
- Text responses appear in blue boxes
- Audio responses play (if supported)

## 📞 **Need Help?**

1. Check the browser console (F12) for errors
2. Try the test page: http://localhost:3000/test.html
3. Restart the server: `npm run dev`

---

**Remember:** Always click "Start Speaking" first before using text input! 