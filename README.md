<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy STDREPO

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/b5de783d-b348-4a6b-9062-9eb5df7f3e5a

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Run the app:
   `npm run dev`

The app uses a local MongoDB instance by default. On first launch, follow the sign-in screen to
set initial student, faculty, and admin passwords. A Gemini API key is not required for the
repository originality audit.

## Project originality audit

When a student previews or submits a project, the server compares its title and abstract with
existing project records and checks for an exact match to an uploaded PDF report. The resulting
repository similarity and originality estimates are shown to students and faculty. They only
compare against this application's archive; they do not detect AI-generated writing, search the
web, or establish plagiarism. Similarity results should be reviewed by faculty and are not, by
themselves, evidence of misconduct.

## Deploy to Render

The GitHub Pages URL only serves static files and cannot run this application's Express API or
database. This repository includes a Render Blueprint in `render.yaml` for a full-stack deployment.

1. Create a MongoDB database (for example, on MongoDB Atlas) and copy its connection URI. Configure
   the database network access to allow connections from your Render service.
2. In Render, choose **New → Blueprint Instance** and connect this GitHub repository.
3. When prompted, set `MONGODB_URI` to the database URI. Render generates `JWT_SECRET`
   automatically.
4. Deploy the Blueprint. It builds the frontend, runs the Express server, and provides a public
   `onrender.com` URL. Complete the initial account setup on that URL.

The Blueprint uses a paid Render web service and a 1 GB persistent disk so uploaded PDF reports
survive restarts and deploys. Do not commit database credentials or other secrets to Git.
