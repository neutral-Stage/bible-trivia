# বাইবেল কুইজ (Bible quiz, Kahoot style, in Bengali)

Questions show on the projector (`host.html`). Everyone joins on their phone (`index.html`) with the 6-digit code or the QR code, taps an answer, and gets points for being right and fast. Halfway it shows the top 5, and at the end a podium with the top 3. Ties are broken by total answer time, so there is always a clear 1st, 2nd and 3rd.

Two question sets are in `js/questions.js`: adults (15, last 3 worth double, 20 seconds each) and kids (12, last 2 worth double, 25 seconds each). Pick the set on the projector before you start. Names and spellings follow the Carey Bengali Bible, and each question shows its verse after the answer.

## Two ways to run it

**1. Online (any network, phones on mobile data are fine)**
Put this folder on any static host (for example GitHub Pages). Open `host.html` on the church laptop, phones open the main page. It connects through free public MQTT brokers (no account, no backend). The first digit of the game code says which broker; if one is down the host tries the next.

**2. Church Wi-Fi, no internet**
On the laptop: `node server.js` (Node.js only, nothing to install). It prints two addresses: open `http://localhost:8080/host.html` on the projector; phones on the same Wi-Fi scan the QR code. Note a phone hotspot usually allows only about 8 to 10 devices, so use a proper router for 60 people.

## Editing questions

Open `js/questions.js` and copy a line:

```
{ t: "প্রশ্ন", o: ["ক", "খ", "গ", "ঘ"], a: 0, ref: "মথি ১:১" },
```

`a` is the position of the right answer (0 = first, 3 = fourth). Add `dbl: true` for double points. You can add a whole new set the same way as `adult` and `kids`; it shows up on the projector automatically.

## Tips

- Press Space, Enter or the right arrow on the laptop to move to the next screen.
- If the laptop browser refreshes, the game picks up where it was. "নতুন খেলা" starts fresh.
- If a phone refreshes, it rejoins with the same name and score.
