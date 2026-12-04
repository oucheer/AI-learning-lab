# Windows bootstrap fix

This patch fixes the PowerShell parser errors reported when running `scripts/bootstrap.ps1` on Windows.

Changes:
- Rewrote `bootstrap.ps1` using ASCII-only messages to avoid Windows PowerShell 5.1 code-page decoding problems.
- Saved every `.ps1` file as UTF-8 with BOM and Windows CRLF line endings.
- Replaced interpolated bracket-prefixed status messages with `-f` formatting.
- Added explicit exit-code checks for `corepack`, `pnpm`, `npm`, `git`, and `uv` commands.
- Updated the README with recovery instructions for users who extracted an older ZIP.

Recommended recovery:
1. Extract the new ZIP to a new folder, or replace `scripts/bootstrap.ps1` with the standalone fixed file.
2. Open PowerShell in the project root.
3. Run `Set-ExecutionPolicy -Scope Process Bypass`.
4. Run `./scripts/bootstrap.ps1`.

The current environment does not include Windows PowerShell, so the script's final parser and install execution must still be confirmed on the user's Windows machine. Encoding and line-ending checks pass in the generated archive.
