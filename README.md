# VPATCH Accounts Web

Static web client for GitHub Pages. It uses Firebase Authentication (email/password) to show the management interface and the existing Firebase Realtime Database REST endpoint for account data.

## Configure Firebase

1. In Firebase Console, enable **Authentication > Sign-in method > Email/Password**.
2. Create the allowed sign-in accounts in **Authentication > Users**. This client has no public sign-up flow.
3. In **Project settings > Your apps**, register a Web app and copy its `apiKey` and `appId` into `web/firebase-config.js`. Confirm the `authDomain`, `projectId`, and `databaseURL` match your project.
4. Add the deployed GitHub Pages origin (for example `https://<owner>.github.io`) to **Authentication > Settings > Authorized domains**.

The Firebase Web API key identifies the project; it is not an access-control secret. Never put a Firebase service-account key or other private credential in this static site.

## Publish with GitHub Pages

The workflow at `.github/workflows/deploy-web.yml` publishes the `web` directory when changes are pushed to `main`. Enable **Settings > Pages > Build and deployment > GitHub Actions** in the repository. If your default branch is not `main`, update the workflow trigger.

## Data access limitation

Firebase Authentication currently gates only this web interface. Realtime Database requests use the same unauthenticated REST access as the existing mobile app. Anyone able to reach the database endpoint may still read or change data unless Firebase Realtime Database Security Rules are configured separately. Do not treat this UI login as database authorization.
