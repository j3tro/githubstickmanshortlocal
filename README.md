# Stickman history shorts (cloud runner)

Each scheduled run makes one ~1 minute 9:16 stickman history short and pushes it to `videos/<slug>/`
(mp4, thumbnail, UPLOAD.md, script). Rules for the agent are in `CLAUDE.md`; the pipeline is in `template/`
and `.claude/skills/stickman-short/`. Setup: `bash setup.sh`.
