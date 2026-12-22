"""Helpers shared by the tests. They look at what your code did, not at how you worded it."""
import json
import re

from sim_model import ScriptedModel, SimModel, call


def numbers(content):
    """Every number in a tool result or an answer, as numbers: "£0.50" gives [0.5]."""
    try:
        data = json.loads(content)
    except (TypeError, ValueError):
        data = content

    def text(value):
        if isinstance(value, dict):
            return " ".join(text(v) for v in value.values())
        return " ".join(map(text, value)) if isinstance(value, list) else str(value)

    return [float(n) for n in re.findall(r"\d+(?:\.\d+)?|\.\d+", text(data))]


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
    """An error result is marked, says something, and holds none of these facts."""
    content = str(result.get("content", ""))
    assert result.get("is_error") is True, f"Mark it with is_error: True. Got: {result!r}"
    assert len(re.findall(r"[A-Za-z]{2,}", content)) >= 3, f"Say what went wrong. Got: {content!r}"
    assert "internal" not in content, "The raw exception text names a private server."
    found = [f for f in facts if f in content]
    assert not found, f"An error must not contain facts such as {found[0]!r}. Got: {content!r}"


def same_setup(model):
    """The follow-up request offers the same tools and instructions as the first."""
    first, second = model.requests[:2]
    assert second["tools"] == first["tools"], "Send the same tools with the second request."
    assert second["system"] == first["system"], "Send the same system text with the second request."
