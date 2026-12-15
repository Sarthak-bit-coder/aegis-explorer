# Run it on your own computer

Windows PowerShell. You need [Node.js 22 or newer](https://nodejs.org) and, for firmware only, [Python 3](https://python.org). None of this uses Claude credits.

## First time
```powershell
cd C:\Users\brijb\Documents\aegis-chat-a
npm install
```
On another computer, get the code first: `git clone -b claude/project-thread-uvg7xv https://github.com/Sarthak-bit-coder/aegis-explorer`, then `cd aegis-explorer`.

Stop anything that keeps running with Ctrl+C.

## Officer app (demo accounts, no password)
```powershell
npm run build:demo
npm run preview:officer
```
Open http://localhost:4173. The call AI runs inside this page: pick a call and press Get suggestion. To add a drone, open Fleet readiness and upload a spec sheet or press "Try it with a random made-up drone".

## Main website
```powershell
npm run dev
```
Open http://localhost:5173.

## Call AI
```powershell
node ai/call-parser/bench/eval.mjs
```
Prints its scores on the made-up test calls.

## Signed approvals and the simulated dock
Keep the officer app running and open a second window:
```powershell
node firmware/relay/relay.mjs
```
It prints an access code. Paste it into the relay box on the Approve page.

## Telegram bot
The bot runs on the [private website](https://aegis-field-approval.vercel.app), not on your computer, because Telegram has to reach it over the internet. Connect it once on the People page; your computer can be off after that. To test its code here:
```powershell
node --test tests/upload-bot.test.js
```

## Dock firmware (ESP32)
```powershell
python -m pip install platformio==6.2.0
if (!(Test-Path firmware\include\config.h)) { Copy-Item firmware\include\config.example.h firmware\include\config.h }
python -m platformio run -d firmware -e esp32dev
```
`config.h` holds your Wi-Fi name and keys and must never go on GitHub. The first build takes about 10 minutes. With the board plugged in by USB:
```powershell
python -m platformio run -d firmware -e esp32dev -t upload
python -m platformio device monitor -b 115200
```
The firmware's own rule tests (`pio test -e native`) are blocked by Windows on this PC, so GitHub runs them on every push.

## Check everything
```powershell
npm test
npx playwright install chromium
npx playwright test -c playwright.app.config.js
npx playwright test
```
The install line is needed once. The last one takes about 10 minutes.
