# Violation Reminder

Reminds people when a New York City traffic violation appears on their vehicle.
One Expo app for iPhone, Android and the browser.

**Status: step 1.** The screens work with made-up data. There is no real login,
database, violation lookup or reminder yet.

## Run it

    npm install
    npm run web        # browser
    npm start          # shows a QR code for a phone

## Where things are

- `src/app/` holds the screens. Each file is one screen.
- `src/components/ui.tsx` holds shared pieces such as buttons and plates.
- `src/state/app-state.tsx` holds the signed-in state and vehicles.
- `src/data/sample.ts` holds the made-up data.
