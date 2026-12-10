# Pagdandi — Travel Like a Local

A community-driven travel platform connecting travellers with local hosts across Uttarakhand, Himachal Pradesh, Meghalaya, Rajasthan, Kerala, Northeast India, and beyond.

## Features Implemented
- **Landing & Discovery**: Editorial homepage, destination search, curated regional destinations, local host discovery with multi-criteria filtering, and 10 experience categories.
- **Firebase Authentication**: Google Sign-In (`signInWithPopup`), Email/Password sign-up/login with email verification, password reset, and Traveller / Local Host role selection.
- **Request-Based Bookings & Real-Time Messaging**: Travellers send date/guest booking requests; hosts accept, reject, suggest alternate dates, or mark completed; real-time Firestore chat threads and notifications.
- **Verified Reviews & Favourites**: Reviews strictly gated in Firestore security rules to completed bookings (1 review per booking) plus saved hosts, experiences, and destinations.
- **Dashboards & Admin Console**: Separate Traveller Dashboard, Local Host Workspace (listing CRUD + booking responses), and protected Admin Console (host verification, user suspension, report moderation, and demo catalog seeding).

## Firebase Console Configuration Notes
1. **Google Sign-In**: Pre-configured via AI Studio Firebase provisioning (`firebase-applet-config.json`).
2. **Email / Password Sign-In**: If you test Email/Password registration, enable **Email/Password** in Firebase Console -> Authentication -> Sign-in method.
3. **Security Rules**: Review `firestore.rules` and `storage.rules` before sharing broadly in production.

## Local Development & Deployment
- Copy `.env.example` to `.env.local` if deploying outside AI Studio.
- Install dependencies: `npm install`
- Run locally: `npm run dev`
- Build for production: `npm run build`
- Lint TypeScript: `npm run lint`
