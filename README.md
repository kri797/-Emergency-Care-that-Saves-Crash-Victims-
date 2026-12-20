# GoldenHour: Crash Detection and Auto-Alert

**Theme:** Emergency Care that Saves Crash Victims

Crash severity in India reached 36.3 deaths per 100 accidents in 2024. The first hour after a crash decides who survives, yet many victims lie unnoticed because nobody knows the crash happened. **GoldenHour turns any smartphone into a crash detector** that alerts emergency contacts and 112 with the exact location, impact severity and medical info, even if the rider cannot move or speak.

## How it works
1. **Monitor.** The phone's accelerometer (50-60 Hz) and GPS speed run during the ride.
2. **Detect.** A three-stage detector (`detector.js`) triggers only when all of these hold:
   - an impact spike of at least 4 g, **and**
   - the phone is then **still for 3 seconds** (the rider is not moving on), **and**
   - the speed before impact was at least 15 km/h (this rejects dropped phones; very hard impacts of 8 g or more still count).
3. **Confirm.** A 20-second countdown with sound and vibration lets a rider who is fine tap **I'M OK** to cancel, which keeps false alarms low.
4. **Alert.** The message is auto-built with a Google Maps location link, impact force, speed before impact, a severity estimate (LOW / MEDIUM / HIGH) and blood group or medical notes. It opens as SMS and WhatsApp to the emergency contacts, with a one-tap **Call 112** button and a link to the nearest trauma hospitals.

## Run it
No install, no dependencies, no server code.

```bash
# unit tests for the detection algorithm
node test/detector.test.js

# run the app locally
python3 -m http.server 8000     # then open http://localhost:8000
```
Phone sensors need **HTTPS**, so for a real-phone test host the folder on GitHub Pages or Netlify Drop, or use `ngrok http 8000`, and open the link on a phone.

**No phone handy?** Press **Simulate crash** in Demo mode. It pushes synthetic accelerometer data (62 km/h, 9 g impact, then stillness) through the real detector, and **Simulate phone drop** shows a false alarm being correctly ignored.

## Files
| File | Purpose |
|---|---|
| `index.html` | Mobile-first web app: monitoring UI, profile, countdown, alert, demo mode |
| `detector.js` | Crash detection algorithm (usable in the browser and in Node) |
| `test/detector.test.js` | 6 tests: high/medium crash, dropped phone, continued movement, pothole, no-GPS |

## Limitations and roadmap
- A browser cannot send SMS silently. It opens a pre-filled SMS/WhatsApp message and calls. A native Android app would send automatically in the background.
- Thresholds are tuned on simulated data. Next step: calibrate with real crash-test and ride datasets.
- Roadmap: ambulance and hospital routing, a responder dashboard, a crowd-reported black-spot map, and integration with 112 / ERSS.
