# Fit Nova Cloud Setup

## Target deployment shape

- API deploys to Google Cloud Run
- Admin panel deploys to Google Cloud Run as a static nginx container
- Database runs on Cloud SQL for PostgreSQL
- Media should later move to Google Cloud Storage

## 1. Provision Google Cloud

Create or select a Google Cloud project, then enable:

- Cloud Run Admin API
- Cloud SQL Admin API
- Secret Manager API
- Artifact Registry API
- Cloud Build API

## 2. Create the PostgreSQL database

Suggested Cloud SQL settings:

- PostgreSQL 16
- Regional instance
- Private IP if mobile/backend networking will stay inside GCP
- Database: `fitnova`
- User: `fitnova_app`

Use the resulting connection string for:

- `DATABASE_URL`
- `DIRECT_URL`

## 3. Secrets

Store these values in Secret Manager:

- `DATABASE_URL`
- `DIRECT_URL`
- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`

## 4. Deploy the API

Build and deploy the container from `apps/api/Dockerfile`. Configure:

- Port: `8080`
- CPU: `1`
- Memory: `512Mi`
- Min instances: `0` for hackathon cost control
- Cloud SQL connection mounted to the service

## 5. Deploy the admin panel

Build and deploy the container from `apps/admin/Dockerfile`. Configure:

- Port: `8080`
- Public unauthenticated access enabled
- `VITE_API_URL` baked at build time to the API service URL

## 6. Firebase admin authentication

- Create a Firebase project linked to the same Google Cloud project when possible
- Enable Google Sign-In
- Mark one seeded user as `ADMIN` in the database
- The admin panel currently expects a Firebase ID token from that admin user

## 7. Razorpay

- Create a Razorpay account
- Configure test keys first
- Use `/payments/order` and `/payments/verify` from the mobile app
- Keep webhook support as a post-hackathon hardening task
