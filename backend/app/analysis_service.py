from uuid import uuid4

from .ai_service import analyse_with_ai
from .schemas import AnalysisResponse, Deliverable, EvidenceItem, MissingItem, ProjectBrief, Question, UnclearItem


def _exact_quote_exists(request: str, quote: str) -> bool:
    return bool(quote and quote in request)


def analyse_request(text: str) -> AnalysisResponse:
    text = text.strip()
    data, ai_processed = analyse_with_ai(text)

    confirmed = []
    for item in data.get("confirmed", []):
        quote = str(item.get("quote", "")).strip()
        if _exact_quote_exists(text, quote):
            confirmed.append(EvidenceItem(
                title=str(item.get("title", "Confirmed requirement")),
                explanation=str(item.get("explanation", "Explicitly stated in the source request.")),
                quote=quote,
            ))

    unclear = [
        UnclearItem(
            original_wording=str(item.get("original_wording", "")),
            why_unclear=str(item.get("why_unclear", "The wording is ambiguous.")),
            needs_clarification=str(item.get("needs_clarification", "Ask the client to clarify this point.")),
        )
        for item in data.get("unclear", [])
        if item.get("original_wording")
    ]
    missing = [
        MissingItem(
            title=str(item.get("title", "Missing decision")),
            explanation=str(item.get("explanation", "This information was not provided.")),
            priority=item.get("priority", "medium") if item.get("priority") in ("high", "medium", "low") else "medium",
        )
        for item in data.get("missing", [])
        if item.get("title")
    ]
    deliverables = [
        Deliverable(
            id=str(uuid4()),
            text=str(item.get("text", "")).strip(),
            status=item.get("status", "suggested") if item.get("status") in ("confirmed", "unclear", "suggested") else "suggested",
        )
        for item in data.get("deliverables", [])
        if item.get("text")
    ]
    question_items = [
        item for item in data.get("questions", [])
        if isinstance(item, dict) and str(item.get("text", "")).strip()
    ][:5]
    question_texts = [str(item["text"]).strip() for item in question_items]
    suggested_questions = [
        "Who will use this, and what should they be able to do?",
        "Which pages or features matter most for the first version?",
        "Do you have examples or a visual style you like?",
        "When would you ideally like the first version ready?",
    ]
    for suggestion in suggested_questions:
        if len(question_texts) >= 4:
            break
        if suggestion.casefold() not in {text.casefold() for text in question_texts}:
            question_texts.append(suggestion)

    questions = [
        Question(
            id=str(uuid4()),
            text=text,
            priority=(
                question_items[index].get("priority", "medium")
                if index < len(question_items)
                and question_items[index].get("priority") in ("high", "medium", "low")
                else "medium"
            ),
        )
        for index, text in enumerate(question_texts[:5])
    ]

    brief = ProjectBrief(
        project_overview=next(
            (f"Project request: {text[:220]}" for _ in [0] if text),
            "To be confirmed",
        ),
        objectives=[item.title for item in confirmed],
        confirmed_scope=[item.title for item in confirmed],
        features_deliverables=[item.text for item in deliverables if item.status == "confirmed"],
        unresolved_decisions=[item.title for item in missing],
        client_clarification_requirements=[item.text for item in questions],
        definition_of_done=[item.text for item in deliverables],
    )
    if not deliverables:
        deliverables = [Deliverable(id=str(uuid4()), text="Confirm the project scope", status="unclear")]
    return AnalysisResponse(
        original_request=text,
        confirmed=confirmed,
        unclear=unclear,
        missing=missing,
        deliverables=deliverables,
        questions=questions,
        brief=brief,
        ai_processed=ai_processed,
    )
