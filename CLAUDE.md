# Project Instructions

## Auto-Deploy Rule

Whenever you finish implementing and verifying a requested code change, automatically run:

```bash
git add .
git commit -m "<clear summary of changes>"
git push origin main
```

Do not wait for the user to ask before committing and pushing verified changes. Always ensure `.env` files and secrets remain ignored and are never committed.
