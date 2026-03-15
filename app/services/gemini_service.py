from __future__ import annotations

import json
import re
from datetime import datetime
from textwrap import dedent

from google import genai
from pydantic import ValidationError

from app.config import Settings
from app.models import FutureScreenshotResponse, IdeaRequest


class GeminiService:
    def __init__(self, settings: Settings) -> None:
        if not settings.gemini_api_key:
            raise ValueError("Missing GEMINI_API_KEY. Add it to your .env file.")
        self._client = genai.Client(api_key=settings.gemini_api_key)
        self._model = settings.gemini_model

    def generate_future_screenshot(
        self, request: IdeaRequest
    ) -> FutureScreenshotResponse:
        future_year = datetime.now().year + 3
        prompt = dedent(
            f"""
            You are generating an original "Future Screenshot" dossier for a founder.
            The job is to pressure-test a startup idea by imagining the world in {future_year}.

            Inputs:
            - Startup idea: {request.idea.strip()}
            - App concept: {(request.app_concept or "Not provided").strip()}
            - Target user: {(request.target_user or "Not provided").strip()}
            - Founder anxiety: {(request.founder_anxiety or "Not provided").strip()}

            Hard requirements:
            - Return exactly three scenarios: success, failure, acquisition.
            - Make each scenario plausible, concrete, and specific.
            - Emphasize second-order consequences, not just first-order wins or losses.
            - Keep the writing sharp and original. Do not copy or closely imitate any
              real publication or review verbatim.
            - Make artifacts feel like screenshots a founder would believe.
            - Use product names, metrics, and reactions that are internally consistent
              across artifacts inside each scenario.
            - The regret interview should sound brutally honest, reflective, and useful.
            - Body paragraphs and comments should be compact enough for a UI card.
            - Reddit content must feel authentic: mixed tones, concrete opinions, not generic.
            - Tweet content must look like real X posts: varied voice, concise phrasing, and
              plausible engagement counts.
            - Never use placeholders like "User123" or "Great product". Make it specific.

            Output guidance:
            - project_name: a credible startup or app name.
            - present_day_hook: one sentence describing the idea right now.
            - Keep output concise and minimal while still useful.
            - investor_memo: 2 to 3 bullets on what matters before building.
            - timeline: 2 to 3 dated milestones from now to {future_year}.
            - second_order_consequences: 2 to 3 clear follow-on effects.
            - brutal_truths: 1 to 2 uncomfortable but actionable insights.
            - TechCrunch artifact: headline, dek, lede, 1 to 2 short body paragraphs,
              and a pull quote.
            - Reddit artifact: original post, one thread summary, and 2 to 3 varied comments.
              Each comment must include author, sentiment, upvotes, reply_to (or null), and body.
            - Tweets artifact: topic, sentiment summary, and 2 to 3 tweets.
              Each tweet must include display_name, handle, text, posted_at, client,
              likes, reposts, replies.
            - Glassdoor artifact: rating, review summary, 1 to 2 pros, 1 to 2 cons, and advice.
            - Regret interview: 2 to 3 concise Q&A pairs.
            - Return JSON only. No markdown fences. No commentary outside the JSON.
            - Use this exact top-level shape:
              {{
                "project_name": "string",
                "present_day_hook": "string",
                "future_year": {future_year},
                "investor_memo": ["string"],
                "scenarios": [
                  {{
                    "scenario": "success",
                    "verdict": "string",
                    "probability_signal": "string",
                    "timeline": ["string"],
                    "second_order_consequences": ["string"],
                    "brutal_truths": ["string"],
                    "artifacts": {{
                      "techcrunch": {{
                        "headline": "string",
                        "dek": "string",
                        "lede": "string",
                        "body": ["string"],
                        "pull_quote": "string"
                      }},
                      "reddit": {{
                        "subreddit": "string",
                        "title": "string",
                        "original_post": "string",
                        "thread_summary": "string",
                        "comments": [
                          {{
                            "author": "string",
                            "sentiment": "string",
                            "upvotes": 128,
                            "reply_to": "string or null",
                            "body": "string"
                          }}
                        ]
                      }},
                      "tweets": {{
                        "topic": "string",
                        "sentiment_summary": "string",
                        "tweets": [
                          {{
                            "display_name": "string",
                            "handle": "@string",
                            "text": "string",
                            "posted_at": "2h",
                            "client": "Web",
                            "likes": 100,
                            "reposts": 20,
                            "replies": 15
                          }}
                        ]
                      }},
                      "glassdoor": {{
                        "rating": 4.2,
                        "reviewer_title": "string",
                        "summary": "string",
                        "pros": ["string"],
                        "cons": ["string"],
                        "advice_to_management": "string"
                      }},
                      "regret_interview": {{
                        "title": "string",
                        "setup": "string",
                        "exchanges": [
                          {{
                            "question": "string",
                            "answer": "string"
                          }}
                        ]
                      }}
                    }}
                  }},
                  {{
                    "scenario": "failure"
                  }},
                  {{
                    "scenario": "acquisition"
                  }}
                ]
              }}
            """
        ).strip()

        try:
            response = self._client.models.generate_content(
                model=self._model,
                contents=prompt,
                config={
                    "temperature": 0.9,
                    "response_mime_type": "application/json",
                    "response_schema": FutureScreenshotResponse,
                },
            )
            if response.parsed:
                return self._compact_response(response.parsed)
            parsed = FutureScreenshotResponse.model_validate_json(response.text)
            return self._compact_response(parsed)
        except Exception:
            response = self._client.models.generate_content(
                model=self._model,
                contents=prompt,
                config={
                    "temperature": 0.9,
                    "response_mime_type": "application/json",
                },
            )
            payload = self._extract_json_payload(response.text)
            try:
                parsed = FutureScreenshotResponse.model_validate(payload)
                return self._compact_response(parsed)
            except ValidationError as exc:
                raise ValueError(f"Model returned invalid JSON structure: {exc}") from exc

    @staticmethod
    def _extract_json_payload(raw_text: str) -> dict:
        text = raw_text.strip()
        if text.startswith("```"):
            lines = [line for line in text.splitlines() if not line.startswith("```")]
            text = "\n".join(lines).strip()

        start = text.find("{")
        end = text.rfind("}")
        if start != -1 and end != -1 and end > start:
            text = text[start : end + 1]

        try:
            return json.loads(text)
        except json.JSONDecodeError:
            sanitized = GeminiService._sanitize_json(text)
            return json.loads(sanitized)

    @staticmethod
    def _sanitize_json(text: str) -> str:
        sanitized = text.replace("\u201c", '"').replace("\u201d", '"')
        sanitized = sanitized.replace("\u2018", "'").replace("\u2019", "'")
        sanitized = re.sub(r",(\s*[}\]])", r"\1", sanitized)
        return sanitized

    @staticmethod
    def _compact_response(data: FutureScreenshotResponse) -> FutureScreenshotResponse:
        data.investor_memo = data.investor_memo[:3]
        data.scenarios = data.scenarios[:3]

        for scenario in data.scenarios:
            scenario.timeline = scenario.timeline[:3]
            scenario.second_order_consequences = scenario.second_order_consequences[:3]
            scenario.brutal_truths = scenario.brutal_truths[:2]

            artifacts = scenario.artifacts
            artifacts.techcrunch.body = artifacts.techcrunch.body[:2]
            artifacts.reddit.comments = artifacts.reddit.comments[:3]
            artifacts.tweets.tweets = artifacts.tweets.tweets[:3]
            artifacts.glassdoor.pros = artifacts.glassdoor.pros[:2]
            artifacts.glassdoor.cons = artifacts.glassdoor.cons[:2]
            artifacts.regret_interview.exchanges = artifacts.regret_interview.exchanges[:3]


        return data
