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


_NEGATIVE = re.compile(r"(?:\b(?:not|never|cannot|no|nothing|unable|failed|whether|if)\b|n['\u2019]t\b)[^.!?;,\n]*", re.I)


def _states(content, fact):
    """Does this text claim the fact? "Status: processing" does. "A problem processing the request" does not."""
    if re.search(r"[\dA-Z]", fact):
        return fact in content
    said = _NEGATIVE.sub(" ", content)
    return re.search(rf"(?:\b(?:is|was|been|be|being|has|already|probably|now|status|and)\b|[:=])[\s\"':=]*(?:\w+ )?{re.escape(fact)}\b"
                     r"(?=\s*(?:[.,;!?\"'})\]]|$|(?:and|on|at|by|to|yesterday|today|tomorrow)\b))", said, re.I) is not None


def check_error(result, *facts):
    """An error result is marked, says something, and states none of these facts."""
    content = str(result.get("content", ""))
    assert result.get("is_error") is True, f"Mark it with is_error: True. Got: {result!r}"
    assert len(re.findall(r"[A-Za-z]{2,}", content)) >= 3, f"Say what went wrong. Got: {content!r}"
    assert ".internal" not in content, "The raw exception text names a private server."
    found = [f for f in facts if _states(content, f)]
    assert not found, f"An error must not contain facts such as {found[0]!r}. Got: {content!r}"


_NOT_FOUND = re.compile(
    r"(?:\bnot|n['\u2019]t|\bcannot|\bunable to) (?:be )?(?:find|found|locate|located)\b(?! out)|\bno such\b|\bnothing (?:was |could be )?found\b|"
    r"(?:\bnot|n['\u2019]t|no longer) exists?\b|\bno (?:matching )?(?:order|appointment|parcel|record|match)(?:es|s)?\b|\bfound no\b|\bunknown (?:order|appointment|parcel)\b", re.I)
_BAD_NUMBER = re.compile(r"\binvalid\b|(?:\bnot|n['\u2019]t) (?:an? )?(?:valid|recogni[sz]ed|real)\b|\bnumber (?:is|was|looks) (?:wrong|incorrect)\b", re.I)


def check_outage(result, thing, *facts):
    """An outage is an error of its own, however it is worded: not a missing record, and not a bad number."""
    check_error(result, *facts)
    content = re.sub(r"(?:does not|doesn['\u2019]t) mean[^.!?;]*", "", str(result["content"]))
    article = "an" if thing[0] in "aeiou" else "a"
    assert not _NOT_FOUND.search(content), f"An outage is not a missing {thing}: nobody could look. Say something different. Got: {content!r}"
    assert not _BAD_NUMBER.search(content), f"An outage is not {article} {thing} number that is wrong. Say something different. Got: {content!r}"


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
