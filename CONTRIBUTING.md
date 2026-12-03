# Contributing to euready

Thanks for wanting to help. The most useful contribution is a wrong finding with a small
repository that reproduces it: a false positive on a real project, or a gap a check should
have caught. Fixes, new disclosure languages and corrections to a legal reference are welcome
too.

For a security problem, follow [SECURITY.md](SECURITY.md) instead of opening an issue.

## Setting up

You need Node 22 or newer.

```bash
git clone https://github.com/likeBloodMoon/euready.git
cd euready
npm ci
```

| Command | What it does |
| --- | --- |
| `npm test` | The test suite (`node --test`) |
| `npm run typecheck` | `tsc` over the JSDoc types in `bin/` and `src/` |
| `node bin/euready.js examples/next-chat-app` | Runs the CLI on the example project |

The code is plain JavaScript with `// @ts-check` and JSDoc types, so there is no build step
and the GitHub Action runs straight from the checkout.

## How the code is laid out

| Path | What it holds |
| --- | --- |
| `src/project.js` | Walks the repository and decides what kind of project it is |
| `src/checks/` | One file per law. Each returns a list of results |
| `src/rules.js` | Every check id with its title, legal reference and fix |
| `src/report.js` | Text, JSON, SARIF and Markdown output |
| `skills/euready/` | The agent skill, its law references and templates |
| `action.yml` | The GitHub Action |

## Before you open a pull request

- Run `npm test` and `npm run typecheck`. CI runs both on Linux with Node 22, 24 and 26, and
  on Windows and macOS with Node 24.
- A change to a check comes with a test in `test/scan.test.js` that fails without it. The
  `fixture()` helper there builds a throwaway repository from an object of file contents.
- A new check gets an entry in `src/rules.js`, a section in `docs/checks.md`, a row in the
  skill's table and reference page, and a line in `CHANGELOG.md`.
- A legal reference cites the article and links to EUR-Lex or a Commission page. Secondary
  sources can explain, but they do not go in a rule.
- Keep runtime dependencies at zero. If something seems to need one, open an issue first.

## Adding a disclosure language

Add the phrasing to `DISCLOSURE` in `src/checks/ai.js` and a row to
`skills/euready/references/templates/ai-disclosure.md`. A test checks that every row of the
template is recognised. Please say in the pull request whether you are a native speaker.

## What will not be merged

- Anything that tells a user they "comply" or are "compliant". euready reports evidence.
- A check that needs the network or runs the project's code to work, unless it is opt in.
- Rules for laws outside the EU. Other tools cover them better.

## Code of conduct

Everyone taking part is expected to follow the [code of conduct](CODE_OF_CONDUCT.md).
