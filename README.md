# AutoRadar

AutoRadar helps drivers keep track of their vehicles in one place, starting with
reminders when a New York City traffic violation appears on a plate.
One app for iPhone, Android and the browser.

**Status: step 2, in progress.** The database and its access rules are live in Supabase.
Login codes still need an email service before anyone can sign in. Without the settings
below, the app runs with made-up data. There is no violation lookup or reminder yet.

## Features

Being built first:

- Traffic violation alerts, including parking tickets, speed cameras and red-light cameras
- More than one vehicle per person

Planned for later:

- Toll and E-ZPass reminders
- Registration renewal reminders
- Insurance expiration reminders
- Vehicle inspection and maintenance reminders

## Run it on your computer

1. Install [Node.js](https://nodejs.org) version 24 (24.3 or newer). It runs the
   tools that build the app.
2. Download the code and its parts:

       git clone https://github.com/shahed92/AutoRadar.git
       cd AutoRadar
       npm install

3. Start the browser version:

       npm run web

## Run it on a phone

Expo Go is a free app that opens AutoRadar on a phone while we are building it.

1. Install [Expo Go](https://expo.dev/go). It must support Expo SDK 58, the version
   this app uses. If it says the project is incompatible, use the browser version
   for now.
2. Connect the phone and the computer to the same Wi-Fi.
3. On an iPhone, Expo Go may ask you to sign in. Create a free Expo account, sign in
   inside Expo Go, then run `npx expo login` on the computer with the same account.
4. On the computer, run `npm start`. It shows a QR code.
5. Scan the code with the Camera app on an iPhone, or from inside Expo Go on Android.

## Where things are

- `src/app/` holds the screens. Each file is one screen.
- `src/components/ui.tsx` holds shared pieces such as buttons and plates.
- `src/state/app-state.tsx` shares the signed-in state and vehicles with every screen.
- `src/backend/` talks to Supabase, or pretends to when no project is connected.
- `src/data/sample.ts` holds the made-up data.
- `supabase/migrations/` holds the database tables and the rules for who sees what.

## Connect it to Supabase

Copy `.env.example` to `.env.local` and fill in the two values it asks for. Never put
a key that starts with `sb_secret_` in this project: the code is public.

## Check the access rules

    ./scripts/test-access-rules.sh

This starts a throwaway database and checks that one person cannot see or change
another person's vehicles. It needs Postgres installed.
