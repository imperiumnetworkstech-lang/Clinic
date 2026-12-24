# Firebase setup: website admin

Do this once, signed in with the Google account that should own the project (ideally the clinic's).
The values below go in two places only: `frontend/.env` on your computer and Vercel's
settings. **Never send them by chat or email, and never put them in GitHub.**

## 1. Create the project

1. Open [console.firebase.google.com](https://console.firebase.google.com) and create a project. Google Analytics isn't needed.
2. **Firestore Database → Create database** → location **asia-south1 (Mumbai)** → **Production mode**.
3. In the **Rules** tab, check that it says `if false`. `firebase/firestore.rules` has the exact
   text. This keeps the public out.

Don't switch on Firebase Storage. It isn't used, so the free plan is enough and no card is needed.

## 2. Create the one admin login

1. **Authentication → Get started → Sign-in method → Email/Password → Enable** (leave "Email link" off).
2. **Authentication → Users → Add user**: the admin's email and a long, unique password.
3. **Authentication → Settings → User actions**: untick **Enable create (sign-up)**.

Even if another account existed, only the address in `ADMIN_EMAIL` can open the admin panel.

## 3. Collect the values

| Name                       | Where it is                                                                           |
| -------------------------- | ------------------------------------------------------------------------------------- |
| `FIREBASE_SERVICE_ACCOUNT` | Project settings → **Service accounts** → Generate new private key (downloads a file) |
| `FIREBASE_WEB_API_KEY`     | Project settings → **General** → Web API key                                          |
| `ADMIN_EMAIL`              | The email from step 2                                                                 |

The downloaded file is the master key to everything. Anyone who has it can read the enquiries.

## 4. On your computer

1. Make a folder `frontend/.secrets`, move the downloaded file into it and name it `firebase-key.json`.
2. Copy `frontend/.env.example` to `frontend/.env` and fill in the values.
3. Restart the website and open `http://localhost:5173/admin`.

Git ignores both the folder and `.env`.

## 5. Photos on the live website

Photos are files in the project folder, `frontend/public/media`. Firebase stores only their links.
Vercel doesn't let a live site write to its own folder, so the admin saves each photo to that folder
on GitHub. That needs one more key:

1. **Make the GitHub repository private first** (Settings → General → Danger Zone → Change
   visibility). In a public one, anybody can see every photo, including removed ones.
2. GitHub → your profile picture → Settings → Developer settings → Personal access tokens →
   **Fine-grained tokens** → Generate new token.
3. Repository access: **Only select repositories** → this one. Permissions: **Contents → Read and
   write**, nothing else. Note the expiry date: uploads stop working on that day until you replace it.

Every upload or removal is a commit, so Vercel rebuilds the site each time. A new photo shows at
once anyway; a removed one leaves the pages within a minute and its file goes with the rebuild.

## 6. Settings on Vercel

Vercel → the **website** project → **Settings → Environment Variables**, for **Production** only,
marked **Sensitive**: the three Firebase values (for `FIREBASE_SERVICE_ACCOUNT`, paste the whole
contents of the file) plus

| Name           | Value                                      |
| -------------- | ------------------------------------------ |
| `GITHUB_TOKEN` | the token from step 5                      |
| `GITHUB_REPO`  | `owner/name`, as in the repository address |

Redeploy. `API_ORIGIN` isn't used any more.

## 7. First sign-in

Open `/admin`, enter the email and password, scan the QR code with Google Authenticator or Microsoft
Authenticator, and type the 6-digit code. Do this straight after step 6: the first person to sign in
with the password is the one who links their phone.

## If something goes wrong

- **Forgot password:** use the link on the sign-in page.
- **Lost phone:** Firestore → `private` → delete the `two-step` document, then sign in and scan again.
- **Key file leaked:** Google Cloud → IAM → Service accounts → Keys: delete the old key, generate a
  new one and replace it in both places. Delete `private/two-step` too, because it is locked with the old key.
- **Firebase is down:** the website stays up with its built-in text. The gallery may show empty until
  Firebase is back, so a removed patient photo can't return. Booking falls back to WhatsApp.

## Good to know

- Videos and larger files: put them in the project folder and push, as before. The admin panel
  uploads photos only.
- Working on your computer: uploads go into `frontend/public/media` there. Push them to GitHub, or
  the live site will have a link to a photo it doesn't have. Run `git pull` before you start, to get
  the photos uploaded on the live site.
- **Removed photos stay in the project's GitHub history**, even though they are off the website. If
  a patient withdraws consent, ask the developer to remove the photo from the history as well.
- Delete enquiries that are no longer needed; the privacy policy promises this.
