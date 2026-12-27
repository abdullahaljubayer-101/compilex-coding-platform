# Handover

Notes for the person who deploys CompileX. They grow with each phase and are completed at the end. Remove this file and `PROGRESS.md` before merging.

## Before merging

- Delete the branch `screenshots`. GitHub Actions saves pictures of every page there. It has its own history with one commit and must never be merged.
- Remove the job `screenshots` from `.github/workflows/ci.yml`. It is the only job that may write to the repo.

## Vercel settings

- If Vercel builds every branch, tell it to ignore `screenshots`. There is no app in it.
