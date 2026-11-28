# Contributing

Issues and pull requests are welcome.

## Set up

Server:

```bash
cd server
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
pytest
```

Client:

```bash
cd client
npm install
npm run typecheck
npm run build
```

CI runs the same commands on every pull request.

## Guidelines

- Keep one component per file, and keep `app/page.tsx` to composition only.
- Define colours, sizes, spacing and radii as tokens in `client/app/globals.css`, and support dark mode.
- Add a test for any change to the server's validation or limits.
- Write commit messages in the imperative, under 15 words.
