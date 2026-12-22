"""Helpers shared by the tests. They look at what your code did, not at how you worded it."""
import json
import re

from sim_model import ScriptedModel, SimModel, call


def _values(content):
    """The text in a tool result, without the names of its fields."""
    try:
        data = json.loads(content)
    except (TypeError, ValueError):
        data = content

    def text(value):
        if isinstance(value, dict):
            return " ".join(text(v) for v in value.values())
        return " ".join(map(text, value)) if isinstance(value, list) else str(value)

    return text(data)


def numbers(content):
    """Every number in a tool result or an answer, as numbers: "£0.50" gives [0.5]."""
    return [float(n) for n in re.findall(r"\d+(?:\.\d+)?|\.\d+", _values(content))]


def results_sent(model):
    """The tool_result blocks that your code sent back to the model."""
    return [b for r in model.requests[1:2] for b in r["messages"][-1]["content"] if isinstance(b, dict) and b.get("type") == "tool_result"]


def result_of(answer, person, question=None, tool=None, inputs=None):
    """The one tool_result your code sends, for a question or for a tool request of our own."""
    model = ScriptedModel([call(tool, inputs)]) if tool else SimModel()
    answer(model, question or "anything", person)
    sent = results_sent(model)
    assert len(sent) == 1, f"Expected one tool result to be sent for {question or (tool, inputs)}, saw {len(sent)}."
    return sent[0]


def check_error(result, *facts):
    """An error result is marked, says something, and holds none of these facts. How it is worded is not judged."""
    content = str(result.get("content", ""))
    assert result.get("is_error") is True, f"Mark it with is_error: True. Got: {result!r}"
    assert len(re.findall(r"[A-Za-z]{2,}", _values(content))) >= 3, f"Say what went wrong. Got: {content!r}"
    assert ".internal" not in content, "The raw exception text names a private server."
    try:
        data = json.loads(content)
    except ValueError:
        data = content
    fields = [str(v) for v in data.values()] if isinstance(data, dict) else []
    # Dates and names can't be there by chance. A status such as "processing" is an ordinary word, unless it is a field of its own.
    found = [x for x in facts if x in fields or (re.search(r"[\dA-Z]", x) and x in content)]
    assert not found, f"An error must not contain facts such as {found[0]!r}. Got: {content!r}"


def check_failure(result, reason, *facts):
    """An error with the two fields that Section 4 describes: a sentence for the model, and a reason for code."""
    check_error(result, *facts)
    content = result["content"]
    try:
        data = json.loads(content)
    except (TypeError, ValueError):
        data = None
    assert isinstance(data, dict) and set(data) == {"error", "reason"}, f"Send exactly two fields, error and reason, as JSON text. Got: {content!r}"
    assert data["reason"] == reason, f"The reason should be {reason!r}. Got: {content!r}"
    assert isinstance(data["error"], str) and len(re.findall(r"[A-Za-z]{2,}", data["error"])) >= 3, f"Put a sentence in error. Got: {content!r}"


def check_outage(result, *others):
    """An outage has its own reason, and a sentence that isn't used for other failures."""
    check_failure(result, "unavailable")
    def plain(content):
        # The other failure may still be unfinished, so its content can be anything.
        try:
            content = json.loads(content)["error"]
        except (TypeError, ValueError, KeyError):
            pass
        return re.sub(r"[\W\d_]+", " ", str(content)).strip().lower()
    assert plain(result["content"]) not in map(plain, others), f"You say the same for another failure. An outage needs its own sentence. Got: {result['content']!r}"


def check_together(model):
    """All the results go back in one message, right after the requests they answer."""
    asked, last = model.requests[1]["messages"][-2:]
    calls = [b for b in asked["content"] if isinstance(b, dict) and b.get("type") == "tool_use"] if asked["role"] == "assistant" else []
    assert calls and len(calls) == len(results_sent(model)) and last["role"] == "user", "Send all the results in one user message, not in a message each."


def same_setup(model):
    """The follow-up request offers the same tools and instructions as the first."""
    first, second = model.requests[:2]
    assert second["tools"] == first["tools"], "Send the same tools with the second request."
    assert second["system"] == first["system"], "Send the same system text with the second request."
