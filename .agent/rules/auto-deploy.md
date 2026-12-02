---
trigger: always_on
---

# Auto-Deploy Rule

Whenever you finish implementing and verifying a requested code change:

1. Ensure no secrets or `.env` files are staged (check `git status` if needed).
2. Automatically run:
   ```bash
   git add .
   git commit -m "<clear summary of changes>"
   git push origin main
   ```
   without waiting for the user to ask.
