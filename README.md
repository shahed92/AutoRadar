# AutoRadar

AutoRadar helps drivers keep track of their vehicles in one place, starting with
reminders when a New York City traffic violation appears on a plate.
One app for iPhone, Android and the browser.

**Status: step 4 done.** Anyone can look up a plate or ticket number. People can also sign in
with Google or an emailed code, save vehicles, see their real New York City parking tickets
and camera violations, and get reminders by email.
Try it at https://shahed92.github.io/AutoRadar/.

| Step | What it added |
| --- | --- |
| 1 | The screens, with made-up data |
| 2 | Real login and private, saved vehicles |
| 3 | Real NYC violations for each vehicle, with due dates, totals due and paid, by year or by dates |
| 4 | A check every morning, with emails about new tickets and tickets due soon |
| 4+ | A welcome page, a public ticket search, Google sign-in, with light and dark colors |
| 5 | Security review: a 20 vehicle limit, account deletion, a privacy page and a robot check |
| 5+ | New signed-in pages with a menu, a new logo, and "Coming soon" pages for planned reminders |
| 6 | Notifications on phones and computers, next to the reminder emails |
| 7 | Registration, insurance and inspection reminders, filled in from photos |

## Features

Being built first:

- Traffic violation alerts, including parking tickets, speed cameras and red-light cameras
- More than one vehicle per person
- Registration, insurance and inspection reminders, typed in or read from photos

Planned for later:

- Toll and E-ZPass reminders
- Vehicle maintenance reminders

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
- `src/search.ts` finds tickets without signing in, straight from NYC's public records.
- `src/state/app-state.tsx` shares the signed-in state and vehicles with every screen.
- `src/backend/` talks to Supabase, or pretends to when no project is connected.
- `src/photos/` reads photos: `scan.web.ts` runs the reader, `read.ts` finds the dates and details,
  and `match.ts` suggests the vehicle.
- `public/photo-worker.js` straightens and sharpens photos in the background.
- `src/data/sample.ts` holds the made-up data.
- `supabase/migrations/` holds the database tables and the rules for who sees what.
- `supabase/functions/check-violations/` looks up a person's plates in
  [NYC's public records](https://data.cityofnewyork.us/d/nc67-uf89) when they open the app.
- `supabase/functions/daily-reminders/` does it for everyone each morning, then sends the emails.

## How due dates work

NYC's records have no due date, so the app shows 30 days after the issue date. That is
[how long NYC gives](https://www.nyc.gov/main/services/parking-and-camera-tickets) before
late fees start. For camera tickets NYC counts from the notice it mails, so the real
date can be later.

## How reminders work

Every morning, Supabase's scheduler starts `daily-reminders`. It checks every vehicle, then
sends each person at most one email per run, listing:

- unpaid tickets that appeared since the vehicle was added and have not been opened in the app
- unpaid tickets whose due date is within the next 7 days

Each ticket is emailed once for each reason. The emails are sent through a Gmail account. Its
address and app password are saved in Supabase as `GMAIL_ADDRESS` and `GMAIL_APP_PASSWORD`,
never in this code.

## How photos are read

"Add from Photos" works in the website version. Everything happens on the person's own device:

1. The picture is checked (JPEG, PNG, WebP or HEIC only), turned the right way up, resized, and made
   clearer.
2. [Tesseract](https://github.com/naptha/tesseract.js), a free text reader, finds the words. It
   comes from our own website (about 6 MB, once) and is only downloaded when it is needed.
   `scripts/copy-photo-tools.mjs` puts it there before each build.
3. `read.ts` looks for the details. A date counts as the expiration date only when the document
   says so. Otherwise it stays empty and the person chooses or types it.
4. The person checks every card and confirms the vehicle. Only then is anything saved, and only the
   last 4 characters of a VIN or policy number.

HEIC photos are opened by the browser, or by [heic-to](https://github.com/hoppergee/heic-to)
(LGPL-3.0, used unchanged) where the browser cannot.

## How date reminders work

The same morning run sends an email, and a notification where they are on, 60, 30, 15, 7 and 1 days
before each date and on the day. People can choose other steps or turn them off. The database
works out what is due from the dates as they are that morning, so changing a date cancels the old
reminders, and `vehicle_reminder_notices` makes sure that nothing is sent twice.

## Connect it to Supabase

Copy `.env.example` to `.env.local` and fill in the two values it asks for. Never put
a key that starts with `sb_secret_` in this project: the code is public.

## Check the access rules

    ./scripts/test-access-rules.sh

This starts a throwaway database and checks that one person cannot see or change
another person's vehicles, and that each reminder goes to the right person only once.
It needs Postgres installed.

## Check how records, dates and emails are written

    npm test
