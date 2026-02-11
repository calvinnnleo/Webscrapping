def clean_text(text: str, max_chars: int = 6000) -> str:
    if not text:
        return ""

    text = text.replace("\n", " ").replace("\r", " ").replace("\t", " ")
    text = " ".join(text.split())

    return text[:max_chars]
