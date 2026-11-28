# 🚀 TaxSoln AI Copilot & Executive Dashboard — Chrome Extension (Manifest V3)

Is extension se aap poore **TaxSoln Enterprise Project** ko Chrome ke toolbar se **1-Click** me access kar sakte hain.

---

## 📌 Extension Features

1. **1-Click Launch:**
   - Chrome toolbar me TaxSoln icon par click karte hi dashboard open ho jayega.
   - Agar dashboard pehle se kisi tab me khula hai, toh ye automatically us tab par switch karega (duplicate tabs open nahi honge).
2. **Dual-Mode Smart Engine:**
   - **Live Server Mode:** Agar aapne `start-all.bat` ya `npm run dev` chalu kiya hai, toh ye automatically `http://localhost:5173` kholega.
   - **Standalone Bundled Mode:** Agar dev server band hai, tab bhi ye extension ke andar bundled poore React dashboard ko kholega (`chrome-extension://.../index.html`) aur backend (`http://localhost:5000`) se connect karega.
3. **Right-Click Context Menu Options:**
   - 🚀 *Open TaxSoln Dashboard (Tab)*
   - 🪟 *Open in Standalone App Window* (Dedicated desktop app window without address bar)
   - 📑 *Open in Chrome Side Panel* (Side panel view)
   - ⚡ *Open Live Server (localhost:5173)*

---

## 🛠️ Installation Guide (Sirf 15 Seconds)

1. **Chrome / Brave / Edge** browser open karein.
2. Address bar me type karein:
   ```
   chrome://extensions/
   ```
3. Top-right corner me **"Developer mode"** toggle ko **ON** karein.
4. Top-left me **"Load unpacked"** button par click karein.
5. Is folder ko select karein:
   ```
   c:\Users\lokes\OneDrive\Desktop\Taxpayer-Master-AI-Dashboard\extension
   ```
6. **Done!** Chrome toolbar me **TaxSoln** ka icon pin kar lein. Ab jab bhi aap icon par click karenge, TaxSoln Dashboard open ho jayega!
