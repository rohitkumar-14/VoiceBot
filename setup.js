const fs = require("fs");
const path = require("path");
const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

console.log("🚀 Revolt Motors Voice Assistant Setup");
console.log("=====================================\n");

async function setup() {
  try {
    const envPath = path.join(__dirname, ".env");
    let envContent = "";

    if (fs.existsSync(envPath)) {
      console.log("📁 Found existing .env file");
      envContent = fs.readFileSync(envPath, "utf8");
    } else {
      console.log("📝 Creating new .env file...");
    }

    const apiKey = await question("Enter your Gemini API key: ");
    if (!apiKey || apiKey.trim() === "") {
      console.log(
        "❌ API key is required. Please get one from https://aistudio.google.com/"
      );
      process.exit(1);
    }

    const newEnvContent = `# Gemini API Configuration
GEMINI_API_KEY=${apiKey}

# Server Configuration
PORT=3000

# Development Settings
NODE_ENV=development
`;

    fs.writeFileSync(envPath, newEnvContent);
    console.log("✅ .env file updated successfully");

    console.log("\n🧪 Testing Gemini API key...");

    require("dotenv").config();

    const { GoogleGenerativeAI } = require("@google/generative-ai");
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

    try {
      const model = genAI.getGenerativeModel({
        model: "gemini-1.5-flash-latest",
      });
      const result = await model.generateContent(
        "Hello, this is a test message."
      );
      const response = await result.response;

      console.log("✅ Gemini API key is valid!");
      console.log(`📝 Test response: "${response.text()}"`);
    } catch (error) {
      console.log("❌ Gemini API key test failed:", error.message);
      console.log("Please check your API key and try again.");
      process.exit(1);
    }

    console.log("\n🎉 Setup completed successfully!");
    console.log("\n📋 Next steps:");
    console.log('1. Run "npm run dev" to start the development server');
    console.log("2. Open http://localhost:3000 in your browser");
    console.log('3. Click "Start Speaking" to begin voice chat');
    console.log("\n📚 For more information, see README.md");
  } catch (error) {
    console.error("❌ Setup failed:", error.message);
    process.exit(1);
  } finally {
    rl.close();
  }
}

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

setup();
