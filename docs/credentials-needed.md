# Credentials Needed From You

You asked me to tell you exactly when I need Gemini, Firebase, Razorpay, and Google Cloud details. This is the handoff list.

## 1. Gemini API

Send this in chat when you are ready to activate live food analysis:

- `GEMINI_API_KEY`

Used for:

- `POST /food/analyze`
- future AI health coach
- future smart meal recommendation

Until then, the backend uses a fallback nutrition response for common foods.

## 2. Firebase Authentication

Send these in chat when you want real Google login and admin token verification:

- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`

Used for:

- `POST /auth/google`
- all protected user routes
- all admin routes

You will also need one Firebase-authenticated user to be marked as `ADMIN` in the database.

## 3. Razorpay

Send these in chat when you want real premium subscriptions:

- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`

Used for:

- `POST /payments/order`
- `POST /payments/verify`

## 4. Google Cloud / MySQL / Storage

Send these when you want me to connect production infrastructure:

- Cloud SQL MySQL connection string for `DATABASE_URL`
- direct MySQL connection string for `DIRECT_URL`
- Google Cloud Storage bucket name if uploads should move from local disk to GCS
- Cloud Run service URL once deployed

## 5. What you can send right now

If you want me to activate integrations in the next step, send these directly in chat:

1. `GEMINI_API_KEY`
2. `FIREBASE_PROJECT_ID`
3. `FIREBASE_CLIENT_EMAIL`
4. `FIREBASE_PRIVATE_KEY`
5. `RAZORPAY_KEY_ID`
6. `RAZORPAY_KEY_SECRET`
7. `DATABASE_URL`
8. `DIRECT_URL`

Once you send them, I can wire them into the backend and tell you the next verification step.
