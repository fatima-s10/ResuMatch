# modules/preprocessor.py
# NLP preprocessing pipeline: tokenization, lemmatization, stopword removal

import re
import string
import spacy

# Load spaCy model (small English pipeline)
_NLP = None


def get_nlp():
    global _NLP
    if _NLP is None:
        try:
            _NLP = spacy.load("en_core_web_sm")
        except OSError:
            # Fallback: download the model programmatically
            import subprocess
            subprocess.run(["python", "-m", "spacy", "download", "en_core_web_sm"],
                           capture_output=True)
            _NLP = spacy.load("en_core_web_sm")
    return _NLP


def clean_text(text: str) -> str:
    """Basic cleaning before spaCy processing."""
    text = text.lower()
    # Remove URLs
    text = re.sub(r'http\S+|www\S+', '', text)
    # Remove email addresses
    text = re.sub(r'\S+@\S+', '', text)
    # Remove phone numbers
    text = re.sub(r'[\+\(]?[1-9][0-9 .\-\(\)]{8,}[0-9]', '', text)
    # Remove special characters (keep letters, numbers, spaces, hyphens)
    text = re.sub(r'[^a-z0-9\s\-]', ' ', text)
    # Collapse whitespace
    text = re.sub(r'\s+', ' ', text).strip()
    return text


def preprocess(text: str) -> str:
    """
    Full NLP preprocessing pipeline:
    1. Basic cleaning
    2. spaCy tokenization
    3. Stopword removal
    4. Punctuation removal
    5. POS-aware lemmatization
    Returns a single cleaned string of lemmatized tokens.
    """
    nlp = get_nlp()
    text = clean_text(text)

    doc = nlp(text)
    tokens = []
    for token in doc:
        # Skip stopwords, punctuation, spaces, numbers-only tokens
        if token.is_stop:
            continue
        if token.is_punct or token.is_space:
            continue
        if token.text.strip() == '' or token.text.isdigit():
            continue
        if len(token.text) < 2:
            continue
        # Use lemma (root form)
        lemma = token.lemma_.strip()
        if lemma and len(lemma) > 1:
            tokens.append(lemma)

    return " ".join(tokens)


def get_token_set(text: str) -> set:
    """Return a set of unique preprocessed tokens from the text."""
    processed = preprocess(text)
    return set(processed.split())
