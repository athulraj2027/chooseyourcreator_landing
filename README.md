# ChooseYourCreator landing page

Waitlist landing page (Next.js 16, Tailwind 4). Sign-ups are written to a Google Sheet.

```bash
npm install
npm run dev
```

## Connect the Google Sheet

1. Create a Google Sheet, then open **Extensions > Apps Script**.
2. Replace the code with `google-apps-script/Code.local.gs` if you have it (the secret is already filled in). Otherwise use `Code.gs` and set `SECRET` to a long random string.
3. **Deploy > New deployment > Web app**. Execute as **Me**, who has access **Anyone**. Authorise it.
4. Copy `.env.example` to `.env.local`. Set `GOOGLE_SHEET_WEBHOOK_URL` to the `/exec` URL and `GOOGLE_SHEET_SECRET` to the same string as `SECRET`.
5. Restart `npm run dev` and submit the form. A `Waitlist` tab appears with the row.

Set the same two variables on your host when you deploy. After editing the script, publish a new version of the deployment.
