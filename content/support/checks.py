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


_NEGATIVE = re.compile(r"(?:\b(?:not|never|cannot|no|nothing|unable|failed|whether|if)\b|n['\u2019]t\b)(?:(?!\b(?:but|however|although|though)\b)[^.!?;,\n])*", re.I)


def _states(content, fact):
    """Does this text claim the fact? "Status: processing" and "your order shipped" do. "A problem processing the request" does not."""
    if re.search(r"[\dA-Z]", fact):
        return fact in content
    said = _NEGATIVE.sub(" ", content)
    return re.search(rf"(?:\b(?:is|was|been|be|being|has|already|probably|now|status|and|order|appointment|parcel)\b(?: [A-Z]*-?\d+\b)?|[:=])[\s\"':=]*(?:\w+ )?{re.escape(fact)}\b"
                     r"(?=\s*(?:[.,;!?\"'})\]]|$|(?:and|on|at|by|to|already|yesterday|today|tomorrow)\b))", said, re.I) is not None


def check_error(result, *facts):
    """An error result is marked, says something, and states none of these facts."""
    content = str(result.get("content", ""))
    assert result.get("is_error") is True, f"Mark it with is_error: True. Got: {result!r}"
    assert len(re.findall(r"[A-Za-z]{2,}", content)) >= 3, f"Say what went wrong. Got: {content!r}"
    assert ".internal" not in content, "The raw exception text names a private server."
    found = [f for f in facts if _states(content, f)]
    assert not found, f"An error must not contain facts such as {found[0]!r}. Got: {content!r}"


# An outage message has to say that something is wrong with the system. That rules out every way of blaming the order or its number alone.
_SYSTEM_PROBLEM = re.compile(
    r"\b(?:down|unavailable|offline|outage|later|again (?:soon|shortly|in)|moment|minutes?|shortly|temporar\w+|currently|right now|at present|problems?|trouble|issues?|errors?|"
    r"fail(?:s|ed|ure|ing)?|went wrong|crash\w*|faults?|broken|maintenance|timed? ?-?out|respon(?:d|ds|ding|se)|interrupted|technical|unreachable|overloaded|busy|unable|could(?: not|n['\u2019]t)|cannot|can['\u2019]t|"
    r"(?:not|n['\u2019]t) (?:currently )?(?:available|working|respond\w*|running|online|reach\w*))\b", re.I)


def _blames(thing):
    """Plain ways of saying that the record is missing, or that its number is wrong."""
    end = r"(?=\s*(?:[.,;!?\"'}]|$))"
    return re.compile(
        rf"(?:\bnot|n['\u2019]t|\bcannot|\bunable to) (?:be )?(?:find|found|locate|located)\b(?!(?: \w+){{0,2}} out\b)|\bnothing (?:was |could be )?found\b|\bfound no\b|"
        rf"(?:\bnot|n['\u2019]t|\bno longer) exists?\b|\bno such {thing}|"
        rf"\bno (?:matching )?(?:{thing}|record|match)(?:e?s)?(?:{end}| (?:was |were |is |could be |has been )?(?:found|located)\b| (?:with|match\w*|exists?)\b)|"
        rf"\b{thing}(?: [A-Z]*-?\d+)? (?:is |was |seems to be |went )?missing\b|(?:\bnot|n['\u2019]t) (?:\w+ )?in our (?:system|records)|(?:\bnot|n['\u2019]t) appear\b|"
        rf"\b(?:invalid|wrong|incorrect|bad|unknown) (?:{thing}|number|id)\b|\bnumber\b[^.!?,;]*\b(?:is|was|looks|seems) (?:wrong|incorrect|invalid|not)\b|\bnumber isn['\u2019]t\b|"
        rf"(?:\bnot|n['\u2019]t) (?:an? )?(?:valid|recogni[sz]ed|real) (?:{thing}|number|id)\b|\b(?:problem|wrong|issue|error) with (?:your|the|that) (?:{thing} )?(?:number|id)\b", re.I)


def check_outage(result, thing, others, *facts):
    """An outage is an error of its own. `others` are the texts used for a missing record and for a bad number."""
    check_error(result, *facts)
    plain = lambda text: re.sub(r"\W+", " ", str(text)).strip().lower()
    content = str(result["content"])
    assert plain(content) not in map(plain, others), f"This is also what you say for a missing {thing} or a bad number. An outage needs a message of its own. Got: {content!r}"
    # "Do not tell the customer that it doesn't exist" and "this is not a wrong number" say the opposite.
    said = re.sub(r"(?:\bdo not|\bdon['\u2019]t|\bnever) (?:say|tell|assume|conclude)\b[^.!?;]*|(?:\bnot|n['\u2019]t) (?:mean\b[^.!?;]*|an? (?:invalid|wrong|incorrect|bad)\b[^.!?;,]*)", " ", _values(content), flags=re.I)
    assert _SYSTEM_PROBLEM.search(said), f"Say that something is wrong with the system, for example that it is unavailable. Got: {content!r}"
    assert not _blames(thing).search(said), f"An outage doesn't mean that the {thing} is missing or its number wrong: nobody could look. Got: {content!r}"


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
