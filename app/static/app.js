const form = document.getElementById("generator-form");
const submitButton = document.getElementById("submit-button");
const statusCard = document.getElementById("status-card");
const resultShell = document.getElementById("result-shell");
const scenarioStage = document.getElementById("scenario-stage");
const tabsContainer = document.getElementById("scenario-tabs");
const fillDemoButton = document.getElementById("fill-demo");
const loadingOverlay = document.getElementById("loading_overlay");
const loadingBar = document.getElementById("loading_bar");
const loadingPct = document.getElementById("loading_pct");
const loadingStage = document.getElementById("loading_stage");

let loadingTimer = null;
let stageTimer = null;

const demoValues = {
  idea: "A 'future screenshot' generator for founders that turns a startup idea into artifacts from three years ahead: media coverage, community chatter, launch hype, employee sentiment, and a regret interview.",
  app_concept:
    "Web app with scenario tabs, polished artifact cards, and a backend that calls Gemini for structured outputs.",
  target_user:
    "Indie founders and early-stage startup teams who want to stress test strategy before shipping.",
  founder_anxiety:
    "The product could become novelty bait instead of a serious strategic tool, or it could reveal uncomfortable truths that make users bounce.",
};

fillDemoButton.addEventListener("click", () => {
  Object.entries(demoValues).forEach(([key, value]) => {
    const element = document.getElementById(key);
    if (element) {
      element.value = value;
    }
  });
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const payload = {
    idea: document.getElementById("idea").value.trim(),
    app_concept: document.getElementById("app_concept").value.trim() || null,
    target_user: document.getElementById("target_user").value.trim() || null,
    founder_anxiety: document.getElementById("founder_anxiety").value.trim() || null,
  };

  submitButton.disabled = true;
  submitButton.textContent = "Generating...";
  startLoading();
  statusCard.classList.remove("hidden");
  resultShell.classList.add("hidden");
  scenarioStage.classList.add("hidden");
  statusCard.innerHTML = `
    <p class="section-kicker">Output</p>
    <h2>Rendering 2029</h2>
    <p>Building three timelines and five artifact types per scenario. This takes a few seconds depending on the model.</p>
  `;

  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await safeParseResponse(response);
    if (!response.ok) {
      throw new Error(extractErrorMessage(data) || "Request failed");
    }

    renderOverview(data);
    renderScenarioTabs(data.scenarios);
    renderScenario(data.scenarios[0]);

    statusCard.classList.add("hidden");
    resultShell.classList.remove("hidden");
    scenarioStage.classList.remove("hidden");
    resultShell.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    statusCard.classList.remove("hidden");
    resultShell.classList.add("hidden");
    scenarioStage.classList.add("hidden");
    statusCard.innerHTML = `
      <p class="section-kicker">Output</p>
      <h2>Generation failed</h2>
      <p>${escapeHtml(extractErrorMessage(error))}</p>
    `;
  } finally {
    stopLoading();
    submitButton.disabled = false;
    submitButton.textContent = "Generate Future Screenshot";
  }
});

function startLoading() {
  const stages = [
    "Initializing pipeline...",
    "Building success/failure/acquisition scenarios...",
    "Rendering press, Reddit, and X artifacts...",
    "Finalizing dossier...",
  ];
  let progress = 3;
  let stageIndex = 0;

  loadingBar.style.width = "3%";
  loadingPct.textContent = "3%";
  loadingStage.textContent = stages[0];
  loadingOverlay.classList.remove("hidden");

  if (loadingTimer) {
    clearInterval(loadingTimer);
  }
  if (stageTimer) {
    clearInterval(stageTimer);
  }

  loadingTimer = window.setInterval(() => {
    progress = Math.min(93, progress + Math.random() * 7 + 1.6);
    const pct = `${Math.floor(progress)}%`;
    loadingBar.style.width = pct;
    loadingPct.textContent = pct;
  }, 260);

  stageTimer = window.setInterval(() => {
    stageIndex = Math.min(stages.length - 1, stageIndex + 1);
    loadingStage.textContent = stages[stageIndex];
  }, 1250);
}

function stopLoading() {
  if (loadingTimer) {
    clearInterval(loadingTimer);
    loadingTimer = null;
  }
  if (stageTimer) {
    clearInterval(stageTimer);
    stageTimer = null;
  }

  loadingBar.style.width = "100%";
  loadingPct.textContent = "100%";
  loadingStage.textContent = "Rendering complete.";

  window.setTimeout(() => {
    loadingOverlay.classList.add("hidden");
  }, 220);
}

async function safeParseResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }
  try {
    return await response.text();
  } catch {
    return null;
  }
}

function extractErrorMessage(errorLike) {
  if (!errorLike) {
    return "Unknown error";
  }

  if (typeof errorLike === "string") {
    return errorLike;
  }

  if (errorLike instanceof Error) {
    return errorLike.message || "Unknown error";
  }

  if (typeof errorLike.message === "string") {
    return errorLike.message;
  }

  if (typeof errorLike.detail === "string") {
    return errorLike.detail;
  }

  if (Array.isArray(errorLike.detail)) {
    return errorLike.detail
      .map((entry) => {
        if (entry?.msg) {
          const location = Array.isArray(entry.loc) ? entry.loc.join(".") : "field";
          return `${location}: ${entry.msg}`;
        }
        return JSON.stringify(entry);
      })
      .join(" | ");
  }

  if (errorLike.detail && typeof errorLike.detail === "object") {
    try {
      return JSON.stringify(errorLike.detail);
    } catch {
      return "Request failed";
    }
  }

  try {
    return JSON.stringify(errorLike);
  } catch {
    return "Request failed";
  }
}
function renderOverview(data) {
  document.getElementById("project-name").textContent = data.project_name;
  document.getElementById("future-year").textContent = data.future_year;
  document.getElementById("present-day-hook").textContent = data.present_day_hook;

  renderList("investor-memo", data.investor_memo);
}

function renderScenarioTabs(scenarios) {
  tabsContainer.innerHTML = "";

  scenarios.forEach((scenario, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `tab-button${index === 0 ? " active" : ""}`;
    button.textContent = scenario.scenario;
    button.addEventListener("click", () => {
      tabsContainer.querySelectorAll(".tab-button").forEach((item) => {
        item.classList.remove("active");
      });
      button.classList.add("active");
      renderScenario(scenario);
    });
    tabsContainer.appendChild(button);
  });
}

function renderScenario(scenario) {
  document.getElementById("scenario-label").textContent = scenario.scenario;
  document.getElementById("scenario-verdict").textContent = scenario.verdict;
  document.getElementById("scenario-probability").textContent =
    scenario.probability_signal;

  renderList("scenario-timeline", scenario.timeline);
  renderList("scenario-consequences", scenario.second_order_consequences);
  renderList("scenario-truths", scenario.brutal_truths);

  const tech = scenario.artifacts.techcrunch;
  document.getElementById("tc-headline").textContent = tech.headline;
  document.getElementById("tc-dek").textContent = tech.dek;
  document.getElementById("tc-lede").textContent = tech.lede;
  document.getElementById("tc-quote").textContent = `"${tech.pull_quote}"`;
  renderParagraphs("tc-body", tech.body);

  const reddit = scenario.artifacts.reddit;
  document.getElementById("reddit-title").textContent = reddit.title;
  document.getElementById("reddit-meta").textContent = reddit.subreddit;
  document.getElementById("reddit-op").textContent = reddit.original_post;
  document.getElementById("reddit-thread-summary").textContent = reddit.thread_summary;
  const firstAuthor = reddit.comments?.[0]?.author || "community";
  document.getElementById("reddit-post-byline").textContent = `u/${String(firstAuthor).replace(/^u\//i, "")} • 5 min ago`;
  renderComments("reddit-comments", reddit.comments);

  const tweets = scenario.artifacts.tweets;
  document.getElementById("tweet-topic").textContent = tweets.topic;
  document.getElementById("tweet-summary").textContent = tweets.sentiment_summary;
  renderTweets("tweet-list", tweets.tweets);

  const glassdoor = scenario.artifacts.glassdoor;
  document.getElementById("gd-title").textContent = glassdoor.reviewer_title;
  document.getElementById("gd-rating").textContent = `${glassdoor.rating.toFixed(1)} / 5`;
  document.getElementById("gd-summary").textContent = glassdoor.summary;
  document.getElementById("gd-advice").textContent = glassdoor.advice_to_management;
  renderList("gd-pros", glassdoor.pros);
  renderList("gd-cons", glassdoor.cons);

  const interview = scenario.artifacts.regret_interview;
  document.getElementById("ri-title").textContent = interview.title;
  document.getElementById("ri-setup").textContent = interview.setup;
  renderInterview("ri-exchanges", interview.exchanges);
}

function renderList(elementId, items) {
  const list = document.getElementById(elementId);
  list.innerHTML = "";
  items.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    list.appendChild(li);
  });
}

function renderParagraphs(elementId, paragraphs) {
  const container = document.getElementById(elementId);
  container.innerHTML = "";
  paragraphs.forEach((paragraph) => {
    const p = document.createElement("p");
    p.textContent = paragraph;
    container.appendChild(p);
  });
}

function renderComments(elementId, comments) {
  const container = document.getElementById(elementId);
  container.innerHTML = "";
  comments.forEach((comment) => {
    const node = document.createElement("div");
    node.className = "reddit-card";
    const author = String(comment.author || "anonymous")
      .replace(/^u\//i, "")
      .replace(/^@/, "");
    const replyTo = comment.reply_to
      ? `<p class="reddit-reply">Replying to u/${escapeHtml(String(comment.reply_to).replace(/^u\//i, ""))}</p>`
      : "";
    const score = Number(comment.upvotes || 0);
    const ageLabel = score > 400 ? "2h" : score > 120 ? "45m" : "Just Now";
    node.innerHTML = `
      <div class="reddit-head">
        <div class="reddit-avatar" aria-hidden="true">
          <span>r</span>
        </div>
        <div class="reddit-meta">
          <strong>u/${escapeHtml(author)}</strong>
          <span>${ageLabel} • ${score} upvotes</span>
        </div>
      </div>
      ${replyTo}
      <p class="reddit-body">${escapeHtml(comment.body)}</p>
    `;
    container.appendChild(node);
  });
}

function renderTweets(elementId, tweets) {
  const container = document.getElementById(elementId);
  container.innerHTML = "";
  tweets.forEach((tweet) => {
    const node = document.createElement("div");
    node.className = "tweet-card tweet";
    const postedAt = tweet.posted_at ? escapeHtml(tweet.posted_at) : "2:41 PM";
    const client = tweet.client ? escapeHtml(tweet.client) : "Twitter Web App";
    const handle = String(tweet.handle || "@user").startsWith("@")
      ? escapeHtml(tweet.handle)
      : `@${escapeHtml(tweet.handle || "user")}`;
    const initials = getInitials(tweet.display_name);
    node.innerHTML = `
      <div class="head">
        <div class="title">
          <div class="tweet-avatar">${escapeHtml(initials)}</div>
          <div class="text">
            <div class="top">
              <span class="tweet_name">${escapeHtml(tweet.display_name)}</span>
            </div>
            <div class="bottom">${handle}</div>
          </div>
        </div>
        <div class="dots">•••</div>
      </div>
      <div class="content">
        <div class="message">${linkifyTweetText(tweet.text)}</div>
        <div class="tweet_info">
          <div>${postedAt}</div>
          <div>&middot;</div>
          <div class="tweet_client">${client}</div>
        </div>
      </div>
      <div class="stats">
        <div class="stat"><span class="count">${formatCompactNumber(tweet.replies)}</span> Replies</div>
        <div class="stat"><span class="count">${formatCompactNumber(tweet.reposts)}</span> Reposts</div>
        <div class="stat"><span class="count">${formatCompactNumber(tweet.likes)}</span> Likes</div>
      </div>
      <div class="tail">
        <span>Reply</span>
        <span>Repost</span>
        <span>Like</span>
        <span>Share</span>
      </div>
    `;
    container.appendChild(node);
  });
}

function formatCompactNumber(value) {
  const number = Number(value || 0);
  if (number >= 1000000) {
    return `${(number / 1000000).toFixed(1)}M`;
  }
  if (number >= 1000) {
    return `${(number / 1000).toFixed(1)}K`;
  }
  return String(number);
}

function getInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2);
  if (!parts.length || !parts[0]) {
    return "U";
  }
  return parts.map((part) => part[0].toUpperCase()).join("");
}

function linkifyTweetText(value) {
  const escaped = escapeHtml(String(value || ""));
  return escaped
    .replace(/(^|\s)(#[a-zA-Z0-9_]+)/g, '$1<span class="highlight">$2</span>')
    .replace(/(^|\s)(@[a-zA-Z0-9_]+)/g, '$1<span class="highlight">$2</span>')
    .replace(/\n/g, "<br>");
}

function renderInterview(elementId, exchanges) {
  const container = document.getElementById(elementId);
  container.innerHTML = "";
  exchanges.forEach((exchange, index) => {
    const node = document.createElement("div");
    node.className = "qa-item";
    node.innerHTML = `
      <div class="qa-head">
        <strong>Q${index + 1}</strong>
      </div>
      <p>${escapeHtml(exchange.question)}</p>
      <strong>A</strong>
      <p>${escapeHtml(exchange.answer)}</p>
    `;
    container.appendChild(node);
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
