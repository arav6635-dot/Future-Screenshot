# Future Screenshot

Future Screenshot is a small full-stack app that pressure-tests startup ideas by generating a dossier from three years in the future.

It produces:

- A fake tech press article
- A Reddit thread
- A Product Hunt launch page
- A Glassdoor review
- A regret interview from the future

Each run generates three scenarios:

- Success
- Failure
- Acquisition

## Stack

- Backend: FastAPI
- Model: Gemini API via `google-genai`
- Frontend: Static HTML, CSS, and JavaScript served by FastAPI

## Setup

1. Create a virtual environment and install dependencies.
2. Copy `.env.example` to `.env`.
3. Add your Gemini API key to `.env`.
4. Run the server:

```bash
uvicorn app.main:app --reload
```

Then open `http://127.0.0.1:8000`.

## Environment variables

- `GEMINI_API_KEY`: required
- `GEMINI_MODEL`: optional, defaults to `gemini-2.5-flash`

If you want a slower, more capable model, set `GEMINI_MODEL=gemini-2.5-pro`.
