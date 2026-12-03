# VPATCH Accounts Web

Static web client for GitHub Pages. `index.html` is the sign-in page and `dashboard.html` is the management page. Firebase Authentication uses local browser persistence; opening the dashboard without a signed-in session redirects to the sign-in page.

The sign-in form can use the browser's password manager. Its optional "remember email" checkbox stores only the email on that device; the site never stores the password. Sessions are separate per browser/device, so each device must sign in once.

## Configure Firebase

1. In Firebase Console, enable **Authentication > Sign-in method > Email/Password**.
2. Create the allowed sign-in accounts in **Authentication > Users**. This client has no public sign-up flow.
3. In **Project settings > Your apps**, register a Web app and copy its `apiKey` and `appId` into `web/firebase-config.js`. Confirm the `authDomain`, `projectId`, and `databaseURL` match your project.
4. Add the deployed GitHub Pages origin (for example `https://<owner>.github.io`) to **Authentication > Settings > Authorized domains**.

The Firebase Web API key identifies the project; it is not an access-control secret. Never put a Firebase service-account key or other private credential in this static site.

## Publish with GitHub Pages

If the files are stored in the repository root, publish the `main` branch from `/(root)` in **Settings > Pages**. If the files are kept in the `web` directory, the workflow at `.github/workflows/deploy-web.yml` publishes that directory; enable **GitHub Actions** as the Pages source. If the default branch is not `main`, update the workflow trigger.

## Data access limitation

Firebase Authentication currently gates only this web interface. Realtime Database requests use the same unauthenticated REST access as the existing mobile app. Anyone able to reach the database endpoint may still read or change data unless Firebase Realtime Database Security Rules are configured separately. Do not treat this UI login as database authorization.
