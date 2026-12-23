# Optional workflows

None of these run. GitHub only starts workflows in `.github/workflows/`; move a file there to
use it.

## Solo-maintainer auto-merge

`auto-merge.yml` turns on auto-merge for every pull request the owner opens.
`update-branches.yml` brings those pull requests level with `main` after each merge. Use them
together. Today Claude turns on auto-merge by hand (`CLAUDE.md`, "Working rules").

Set up once:

1. Settings, General, Pull Requests: "Allow auto-merge" is on (`scripts/bootstrap-repo-settings.sh`
   does this).
2. Create a fine-grained personal access token for this repo only, with read and write access to
   Contents, Pull requests and Workflows.
3. Save it as the repository secret `AUTO_MERGE_TOKEN` (Settings, Secrets and variables, Actions).
4. Move both files into `.github/workflows/` in a pull request.

Without the token, `update-branches.yml` does nothing, and a merge armed by `auto-merge.yml`
does not close issues or start other workflows. Renew the token before it expires.

## Warm cache

`warm-cache.yml` saves a cache from `main` that pull requests can read. It is a template: fill in
the lock file, the path and the command first, and add the matching cache step to `ci.yml`.
