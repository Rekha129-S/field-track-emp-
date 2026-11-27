# FieldTrack Employee Portal

Employee portal for field staff: record one daily attendance entry, manage customer visits and expenses linked to that day, share location, manage tasks, submit work reports, request leave, and read notifications.

The interface follows the FieldTrack dashboard (greeting, shift cards, map, task priorities, and the employee feature list). The Next.js app is the frontend and the API. Data is stored in Supabase when configured, and in a local JSON database until then so every screen works immediately.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000 and choose **Continue as Rekha (demo)**.

Demo account: `rekha@fieldtrack.app` / `demo1234`

Rekha starts the day already checked in at 09:15 AM, matching the reference screen. Check out to record working hours. On **Check In / Out**, use **Reset today's shift** to try check-in again. **My Profile** has **Reset demo data**.

## Features

- Sign in, sign up (Supabase), and log out
- Dashboard with live shift status
- Check in with a required front-camera selfie and device location
- Multiple work shifts per day, with check-in selfies and checkout photos
- Live GPS tracking during active shifts from 09:30 to 18:30, plus location history
- The employee map shares an immediate live update; the admin live map refreshes every 15 seconds
- Tasks with priority and status updates
- Work reports
- Attendance history
- Monthly attendance calendar and CSV downloads for attendance and work reports
- Leave requests and cancellation
- Notifications, including ones created by the actions above
- Profile editing
- Daily Present, Leave, or Weekly Off attendance, including work type, area, travel mode, and day remarks
- Distributor management, with customer details and profile images
- Up to five distinct customer visits per attendance day, with individual GPS check-in/check-out, feedback, remarks, and revisit scheduling
- Daily attendance reports that include the attendance record, visits, and expenses
- Expense entry and history, including receipt uploads and travel reimbursement calculated from kilometres × rate per kilometre (default ₹2/km)
- Dashboard attendance, visit, kilometre, expense, and working-hour summaries with employee quick actions
- Ad-hoc orders attached to an active customer visit

The Supabase-backed workflows require the updated `supabase/schema.sql`. Running it adds the employee-owned data tables and constraints while preserving existing attendance history. The local demo uses the same employee workflows and stores data in `data/db.json`.

## Open in Expo Go on your phone

Connect the phone and computer to the same Wi-Fi. Set `EXPO_PUBLIC_PORTAL_URL` in `mobile/.env.local` to `http://<computer-LAN-IP>:3000`, then run the portal with `npm run dev -- --hostname 0.0.0.0` and Expo with `cd mobile` followed by `npx expo start --lan`. Scan the Expo QR code with Expo Go. The app asks for camera permission for a live front-camera selfie and location permission for check-in and live shift tracking.

On the computer, open `http://localhost:3000` and allow Camera and Location in browser site settings. A phone opened directly in a regular browser at a plain HTTP LAN address may be blocked from camera and GPS; use the Expo Go QR for native camera and location access.

## Connect Supabase

1. Create a project at https://supabase.com.
2. Open the SQL editor and run `supabase/schema.sql`.
3. Under Authentication → Providers → Email, you can turn off “Confirm email” for instant sign-in during development.
4. Copy `.env.example` to `.env.local` and set:

```
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_ANON_KEY=your_anon_key
```

5. Restart `npm run dev`.
6. Create an account on the sign-in page. The anon key stays on the server. Row Level Security limits every employee to their own rows.

The Rekha demo button still uses the local database, so you can preview without writing to Supabase.
