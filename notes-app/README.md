# Notes Appwrite

Vanilla JavaScript + Vite + Appwrite notes app with email/password auth, Google OAuth, searchable notes, dark mode, and document-level permissions.

## Setup

```bash
npm install
npm run dev
```

Copy [.env.example](.env.example) to `.env` and fill in your Appwrite values:

- `VITE_APPWRITE_ENDPOINT`
- `VITE_APPWRITE_PROJECT_ID`
- `VITE_APPWRITE_DATABASE_ID`
- `VITE_APPWRITE_COLLECTION_ID` for your table ID, which is `notes` in this project

## Appwrite Console Checklist

1. Create an Appwrite project and add a Web platform for the Vite dev URL.
2. Enable Email/Password auth and Google OAuth in the Auth section.
3. Create a database, then create a table named `notes`.
4. Add columns for `title`, `description`, `priority`, `isPinned`, `colorCode`, and `authorId`.
5. Set row permissions so each row is readable, updateable, and deletable by its owner.

The app hides the login and notes UI until the environment variables are present.

## Deploy On Appwrite Sites

This app is a static Vite build, so it can be deployed directly to Appwrite Sites with no code changes.

1. In Appwrite Console, open Sites and create a new site from your GitHub repository.
2. Set the root directory to `notes-app`.
3. Use `npm install` as the install command.
4. Use `npm run build` as the build command.
5. Set the output directory to `dist`.
6. Add these environment variables in the site settings so Vite can inject them at build time:
	- `VITE_APPWRITE_ENDPOINT`
	- `VITE_APPWRITE_PROJECT_ID`
	- `VITE_APPWRITE_DATABASE_ID`
	- `VITE_APPWRITE_COLLECTION_ID`
7. Add the Appwrite Site URL as a Web platform in your Appwrite project so auth redirects are allowed.
8. Redeploy the site after any config changes.

If Google sign-in is used, make sure the site URL is also allowed in your Appwrite Auth provider setup.