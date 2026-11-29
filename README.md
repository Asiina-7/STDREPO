<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/b5de783d-b348-4a6b-9062-9eb5df7f3e5a

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Project originality audit

When a student previews or submits a project, the server compares its title and abstract with
existing project records and checks for an exact match to an uploaded PDF report. The resulting
repository similarity and originality estimates are shown to students and faculty. They only
compare against this application's archive; they do not detect AI-generated writing, search the
web, or establish plagiarism. Similarity results should be reviewed by faculty and are not, by
themselves, evidence of misconduct.
