# Cliff Timer

A small web app that estimates how high a cliff is. Drop a stone, tap START when you let go, and tap STOP when you hear it land. Try it at [cliff-timer.vercel.app](https://cliff-timer.vercel.app).

## Features

- Height in meters or feet
- The last five measurements of the session, which you can rename or delete
- Swipe and drag gestures written without a gesture library
- Service worker that caches the app for offline use

## How it works

The height comes from the free-fall formula h = ½ × g × t², or 4.9 × t² in meters. It ignores air resistance and the time the sound takes to travel back up, so it reads a little high on tall cliffs. Reaction time of about 0.2 seconds also adds error.

## Run it locally

```
git clone https://github.com/Alitaro-s/cliff-timer.git
cd cliff-timer
npm install
npm run dev
```

## Built with

React, Vite and vite-plugin-pwa.
