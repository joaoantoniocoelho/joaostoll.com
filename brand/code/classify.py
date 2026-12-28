def classify_article(
    title: str,
    content: str,
    profile: dict,
) -> dict:
    result = evaluate_article(
        title=title,
        content=content,
        profile=profile,
    )

    return {
        "feature_strengths": result["feature_strengths"],
        "importance": result["importance"],
        "why_interesting": result["why_interesting"],
        "topics": result["topics"],
    }


def is_duplicate_story(
    candidate: dict,
    selected: list[dict],
) -> bool:
    """Check whether a candidate repeats a story already selected."""
    if not selected:
        return False

    _require_api_key()

    def story(article):
        return {
            "title": article["title"],
            "excerpt": (article.get("feed_excerpt") or "").strip()[:500],
        }
