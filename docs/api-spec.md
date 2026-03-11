# Fit Nova API Surface

## Public and authenticated routes

- `GET /health`
- `POST /auth/google`
- `GET /user/profile`
- `PUT /user/profile`
- `POST /food/analyze`
- `GET /meals`
- `GET /meals/:id`
- `GET /exercises`
- `GET /programs`
- `GET /programs/:id`
- `POST /log/food`
- `POST /log/water`
- `POST /log/steps`
- `POST /log/weight`
- `GET /progress`
- `GET /reminders`
- `POST /reminders`
- `GET /motivation/today`
- `POST /payments/order`
- `POST /payments/verify`

## Admin routes

- `GET /admin/dashboard`
- `GET /admin/users`
- `GET /admin/meals`
- `POST /admin/meal`
- `GET /admin/exercises`
- `POST /admin/exercise`
- `GET /admin/programs`
- `POST /admin/programs`
- `GET /admin/motivation`
- `POST /admin/motivation`
- `GET /admin/settings`
- `PUT /admin/settings`
- `POST /admin/upload`

## Notes

- All routes except `/health` and `/auth/google` require Firebase bearer tokens.
- Admin routes also require the user to have `role = ADMIN`.
- Razorpay payment verification is signature-based.
- `POST /food/analyze` uses Gemini when `GEMINI_API_KEY` is configured, otherwise it falls back to seeded heuristics.
