from __future__ import annotations

from pydantic import BaseModel, Field


class IdeaRequest(BaseModel):
    idea: str = Field(..., min_length=20, description="Core startup or app idea.")
    app_concept: str | None = Field(
        default=None, description="Product concept, product surface, or user flow."
    )
    target_user: str | None = Field(
        default=None, description="Primary customer or audience."
    )
    founder_anxiety: str | None = Field(
        default=None, description="What could go wrong if this works or fails."
    )


class TechCrunchArtifact(BaseModel):
    headline: str
    dek: str
    lede: str
    body: list[str]
    pull_quote: str


class RedditComment(BaseModel):
    author: str
    sentiment: str
    upvotes: int
    reply_to: str | None = None
    body: str


class RedditArtifact(BaseModel):
    subreddit: str
    title: str
    original_post: str
    thread_summary: str
    comments: list[RedditComment]


class TweetItem(BaseModel):
    display_name: str
    handle: str
    text: str
    posted_at: str | None = None
    client: str | None = None
    likes: int
    reposts: int
    replies: int


class TweetsArtifact(BaseModel):
    topic: str
    sentiment_summary: str
    tweets: list[TweetItem]


class GlassdoorArtifact(BaseModel):
    rating: float
    reviewer_title: str
    summary: str
    pros: list[str]
    cons: list[str]
    advice_to_management: str


class InterviewExchange(BaseModel):
    question: str
    answer: str


class RegretInterviewArtifact(BaseModel):
    title: str
    setup: str
    exchanges: list[InterviewExchange]


class ScenarioArtifacts(BaseModel):
    techcrunch: TechCrunchArtifact
    reddit: RedditArtifact
    tweets: TweetsArtifact
    glassdoor: GlassdoorArtifact
    regret_interview: RegretInterviewArtifact


class ScenarioResult(BaseModel):
    scenario: str
    verdict: str
    probability_signal: str
    timeline: list[str]
    second_order_consequences: list[str]
    brutal_truths: list[str]
    artifacts: ScenarioArtifacts


class FutureScreenshotResponse(BaseModel):
    project_name: str
    present_day_hook: str
    future_year: int
    investor_memo: list[str]
    scenarios: list[ScenarioResult]
