This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

### Frontend (Next.js)

Run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### Backend (FastAPI)

In a separate terminal, run the backend:

```bash
cd backend
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
"# aiml-connect" 



PS C:\Users\dhanu\OneDrive\Desktop\aiml\aiml> python "c:\Users\dhanu\OneDrive\Desktop\aiml\aiml\backend\generate_vapid_keys.py"

============================================================
VAPID Keys Generated Successfully!
============================================================

Add these to your .env file:

VAPID_PUBLIC_KEY=BHj2Eb3wwHcaYcZeKmluiYKd/W9jeKffrvZskH3MxhfdTwRoVTYRgj3ck9j59EO4KX/n0vnvB9NJ9okoWABaT2c=
VAPID_PRIVATE_KEY=PLHzwBk5JzjgRGzUa2Zef/mXby2moNh6Wj+Ym4EzWvw=
VAPID_SUBJECT=mailto:notifications@aiml-connect.edu

============================================================
ℹ️  Key details:
  Public key length: 65 bytes (should be 65)
  Private key length: 32 bytes (should be 32)
============================================================
⚠️  Keep your VAPID_PRIVATE_KEY secure!
Do not commit it to version control.
============================================================

PS C:\Users\dhanu\OneDrive\Desktop\aiml\aiml> 