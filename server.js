import express from "express";
import multer from "multer";
import fetch from "node-fetch";
import path from "path";
import fs from "fs";

const app = express();
const PORT = process.env.PORT || 3000;

// Telegram config
const BOT_TOKEN = "8466271055:AAFJHcvJ3WR2oAI7g1Xky2760qLgM68WXMM";
const CHAT_ID = "-1003016973887";

// storage for uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) =>
    cb(null, Date.now() + "-" + file.originalname)
});

const upload = multer({ storage, limits: { files: 20 } });

app.use(express.static("public"));
app.use(express.urlencoded({ extended: true }));
app.set("view engine", "ejs");
app.set("views", "./views");

// store titles in JSON file
const dbFile = "./titles.json";
if (!fs.existsSync(dbFile)) fs.writeFileSync(dbFile, JSON.stringify([]));

// 🏠 Homepage
app.get("/", (req, res) => {
  res.render("index");
});

// 📤 Upload route
app.post("/upload", upload.array("pictures", 20), async (req, res) => {
  const { title } = req.body;
  let titles = JSON.parse(fs.readFileSync(dbFile));

  // check duplicate
  if (titles.includes(title)) {
    return res.send(`<h2 style="color:red;">❌ Title already exists!</h2>
      <a href="/">Go Back</a>`);
  }

  // save title
  titles.push(title);
  fs.writeFileSync(dbFile, JSON.stringify(titles));

  // send to Telegram
  try {
    // send text
    await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: CHAT_ID, text: `📌 New Upload: ${title}` })
    });

    // send each photo
    for (let file of req.files) {
      const filePath = path.resolve(file.path);
      const formData = new FormData();
      formData.append("chat_id", CHAT_ID);
      formData.append("photo", fs.createReadStream(filePath));

      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, {
        method: "POST",
        body: formData
      });
    }
  } catch (err) {
    console.error("Telegram error:", err);
  }

  res.send(`<h2 style="color:green;">✅ Upload successful!</h2>
    <a href="/">Go Back</a>`);
});

app.listen(PORT, () =>
  console.log(`🚀 Server running at http://localhost:${PORT}`)
);
