def calculate_relevance_score(
    feature_strengths: dict,
    profile: dict,
    importance: int,
    importance_adjustments: dict[int, int] | None = None,
) -> int:
    positive_contributions = []
    negative_penalty = 0.0

    for feature_id, strength in feature_strengths.items():
        feature = profile["features"][feature_id]
        weight = feature["weight"]

        contribution = abs(weight) * STRENGTH_MULTIPLIERS[strength]

        if weight > 0 and contribution > 0:
            positive_contributions.append(contribution)

        elif weight < 0 and contribution > 0:
            negative_penalty += contribution

    positive_contributions.sort(reverse=True)

    score = 0.0

    for index, contribution in enumerate(positive_contributions):
        if index < len(POSITIVE_MATCH_MULTIPLIERS):
            multiplier = POSITIVE_MATCH_MULTIPLIERS[index]
        else:
            multiplier = EXTRA_MATCH_MULTIPLIER

        score += contribution * multiplier

    score += (importance_adjustments or IMPORTANCE_ADJUSTMENTS)[importance]

    score -= min(negative_penalty, 25)

    for feature in profile["features"].values():
        if "direct_match_score_floor" in feature:
            floor = feature["direct_match_score_floor"]
