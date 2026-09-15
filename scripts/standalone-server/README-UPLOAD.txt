Workflow.mk — standalone upload (Linux binaries)

1. On the server, keep existing ~/workflow_suite env files:
   - .env.local (landing)
   - ats/.env
   - hrms/.env
   - .suite-secrets.json / suite.config.json

2. Upload deploy-standalone.zip, extract next to workflow_suite or replace
   the app run folders as instructed by the installer.

3. Copy env into each standalone folder (Next reads process env / .env):
   cp ~/workflow_suite/.env.local ~/deploy-standalone/landing/.env
   cp ~/workflow_suite/ats/.env ~/deploy-standalone/ats/.env
   cp ~/workflow_suite/hrms/.env ~/deploy-standalone/hrms/.env

4. Start (or use PM2 if available):
   cd ~/deploy-standalone
   bash start-all.sh

5. Point Apache/nginx / cPanel reverse proxy:
   workflow.mk      -> 127.0.0.1:3000
   ats.workflow.mk  -> 127.0.0.1:3001
   hr.workflow.mk   -> 127.0.0.1:3002

6. One-time DB (from original source tree if prisma CLI available, or ask host):
   prisma db push with MySQL URLs already in env.
