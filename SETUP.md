# Signr: setup guide

Signr is a website for learning British Sign Language with one friend. Lessons only
open when you have both finished the one before. This guide takes about ten minutes
and needs no coding.

> **Already done for you:** the Supabase project ("signr", London) is created, the database
> setup has been run, and `config.js` already holds the connection details.
> **Skip steps 1 and 3.** You only need steps 2, 4 and 5.

## What is in this folder

| File | What it does |
|---|---|
| `index.html` | The page itself. You never need to touch it. |
| `shared.css` | Your design file, unchanged. |
| `signr.css` | Extra styles for Signr, built on top of `shared.css`. |
| `app.js` | The brain of the app. |
| `course.js` | **The course.** Every lesson, sign and quiz question. Edit this to change the course. |
| `config.js` | Where you paste your two Supabase values (step 3). |
| `supabase-schema.sql` | Sets up your database (step 1). |

## Step 1: Make the database

1. Go to supabase.com, sign in, and press **New project**. Give it any name and a database password (save it somewhere). Wait a minute or two while it sets up.
2. In the left menu, open **SQL Editor**, then **New query**.
3. Open `supabase-schema.sql` in any text editor, copy **everything**, paste it into the query box, and press **Run**.
4. You should see "Success. No rows returned". If you see a red error, copy it to me and I will fix it.

## Step 2: Check sign-in settings

1. In the left menu go to **Authentication**, then **Sign In / Providers** (or **Providers**).
2. Make sure **Email** is switched on.
3. For easy testing you can switch **Confirm email** off, so new accounts work straight away. Switch it back on later if you want people to verify their email.
4. Under **Authentication**, **URL Configuration**, set **Site URL** to the address where your site will live (step 5). Until then you can leave it.

## Step 3: Paste your two values

1. In Supabase go to **Project Settings**, then **API** (or **API Keys**).
2. Copy the **Project URL** and the **anon** key (it may be called the **publishable** key).
3. Open `config.js` and replace `YOUR-PROJECT-URL` and `YOUR-ANON-KEY` with them, keeping the quote marks. These two values are safe to put in a website. The rules from step 1 stop anyone seeing data that is not theirs.

## Step 4: Try it

Upload the folder to Vercel (step 5) and open the address. Make two accounts (one in a normal window, one in a private window works well for testing), create an invite code on one and join with it on the other.

## Step 5: Put it online

Same as your other apps: put this folder in a GitHub repository, then in Vercel choose **Add New Project**, pick the repository, and press **Deploy**. There is nothing to build, so leave every setting as it is. Then copy your new address into the Site URL box from step 2.

## Changing the course

Everything is in `course.js`: lesson titles, signs, the "do this together" tasks and the quiz questions. If you **add or remove a lesson**, also update the lesson list at the very bottom of `supabase-schema.sql` and run that bottom part again in the SQL Editor. Keep lesson ids in order (`l01`, `l02` and so on).

## How "one cannot move on without the other" works

* The app hides locked lessons.
* The database also refuses to save a lesson unless **both** of you finished the one before. So it cannot be skipped even by someone poking at the site.
* A lesson counts as finished for you once you have been through Learn, Practise and passed the Quiz (all but one question right).
* When your friend finishes a lesson your screen updates by itself. A nudge button lets you say "I am ready when you are".
* Ending a pair removes the shared progress for both people.

## Please read: about the BSL content

* **There are no videos built in.** Each sign has two buttons that open the free SignBSL video dictionary and the British Sign dictionary in a new tab. The links are built from a word in `course.js` (the `slug`). If one ever opens the wrong page, change that word.
* **BSL varies by region**, like accents do. The app says so, but a local tutor is the real authority.
* The lessons and quiz questions were written quickly. Before you share this widely, please have a Deaf BSL tutor or fluent signer read through `course.js`. They will spot anything that should be said differently.
* Fingerspelling uses the printable chart on british-sign.co.uk, which has left-handed and right-handed versions.

## Ideas for later

* Your own videos on every sign card.
* A "witness" step where your friend confirms they saw you sign it.
* Streaks you keep as a pair.
