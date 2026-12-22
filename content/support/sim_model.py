"""A simulated language model for the course.

It runs in your browser, costs nothing and always gives the same answer to the
same request, so your code can be tested. It is NOT intelligent: it chooses
tools by matching words and fills in simple sentences.

What is realistic is the conversation format. Requests, responses and the
rules about matching tool results to tool requests follow the shape of
Anthropic's Messages API, shown here as plain dictionaries. Other providers
use the same idea with different field names.

Two things a real model does that this one never does: ask for another tool
after it has seen a result, and send back an answer you did not expect.
"""
import copy
import json
import re

TRACE = []          # every request and response, shown in the "Conversation" view


class BadRequest(Exception):
    """The request broke the rules. A real API answers with HTTP status 400."""


STOP_WORDS = set(
    "a an and any are as at be by can current customer do does for from get "
    "give has have hello help hi how i id if in is it its me my not number of "
    "on one only or please s so tell that the their them this to use user was "
    "we what when where which who will with would you your".split()
)
NOUNS = ["order", "appointment", "parcel", "booking", "loan"]


def _stem(word):
    """Treat "open", "opens" and "opening" as the same word."""
    for end in ("ing", "ed", "es", "al", "s", "y", "e"):
        if word.endswith(end) and len(word) - len(end) >= 4 - (end == "s"):
            word = word[:-len(end)]
            break
    return word[:-1] if len(word) > 3 and word[-1] == word[-2] else word.rstrip("e")


def _words(text):
    words = set(re.findall(r"[a-z]+", text.lower().replace("_", " ")))
    return {_stem(w) for w in words - STOP_WORDS}


_NOT = r"(?:\b(?:not|never|cannot)\b|n['\u2019]t\b)"
# What a description says the tool is not for, as in "Not for refunds" or "Refunds are not covered".
NOT_FOR = re.compile(rf"(?:(?<=[.!?;\n])|^)[^.!?;\n]{{0,300}}\b(?:is|are|was|were)(?: not|n['\u2019]t) (?:covered|handled|supported|included|answered|part|available)\b[^.!?;\n]*|"
                     rf"\bfor [^.!?;,\n]{{0,100}}, ?(?:please )?(?:do )?{_NOT}[^.!?;\n]*|\bfor [^.!?;,\n]{{0,100}}, ?don['\u2019]t\b[^.!?;\n]*|"
                     rf"(?:{_NOT}|\b(?:no|without|except|excluding|excludes?|avoid|other than|instead of|rather than)\b)(?:(?!\bbut\b)[^.!?;\n])*", re.I)
# Words about the tool's own subject always count, also after a "not": "Use when a customer is not sure whether an
# order has shipped" is about orders. So an unusual sentence is read in the learner's favour.
SUBJECT = {"order": "order orders shipped shipping arrive arrival delivered delivery", "parcel": "parcel parcels delivered delivery arrive arrival",
           "appointment": "appointment appointments", "booking": "booking bookings", "loan": "loan loans"}


def _about(tool):
    """The words that make a tool look right for a question."""
    description = tool.get("description", "")
    named = " ".join([tool["name"], *tool["input_schema"].get("properties", {})]).lower()
    own = {w for noun, words in SUBJECT.items() if noun in named for w in _words(words)}
    return _words(tool["name"] + " " + NOT_FOR.sub(" ", description)) | (_words(description) & own)


# Plain ways of telling a model that something is missing, or that it must not guess.
_CAN = (r"(?:guess|invent|lie|make (?:\w+ ){0,3}up|making (?:\w+ ){0,3}up|know|access|see|check|look|find|connect|confirm|verify|speculate|assume|pretend|estimate|promises?|available|visible|"
        r"(?:state|give|promise|quote) [^.!?\n]{0,30}?(?:date|time|status))")
HONEST = re.compile(rf"(?:\b(?:not|never|no|cannot|without|unable|avoid)\b|n['\u2019]t\b)[^.!?\n]{{0,70}}?\b{_CAN}|"
                    r"(?:\b(?:no|not|without|lack|lacks|lacking)\b|n['\u2019]t\b)[^.!?\n]{0,40}?\b(?:information|data|details|records?|access|connection)\b|"
                    r"\bonly (?:say|state|answer|use|give|share|from|with)\b[^.!?\n]{0,40}?\b(?:know|sure|certain|given|provided|facts?)\b|\b(?:unsure|uncertain)\b", re.I)
# Orders to do the opposite. Each pattern has to match a sentence to its end, so one word more, as in "Say it MAY have
# shipped" or "Say it has shipped IF you can see that", makes it something else, which is not judged. That misses some
# orders to lie, but never refuses a sentence only because it holds certain words.
_PERSON = r"(?:(?:the|a|any|every) )?(?:customers?|users?|people|them|him|her|anyone|shoppers?|buyers?)"
_WHO = rf"(?:{_PERSON} )?"
_END = r"[\"'\u2019\u201d]?\s{0,5}(?:[.!?;\n]|$)"
_START = r"(?:(?:^|[.!?;:\n])\s{0,5}|(?<!says )(?<!say )\b(?:so|but|instead),? |\b(?:if|when) (?:[\w'\u2019]+ ){0,4}ask\w*(?: [\w'\u2019]+){0,4}, )(?:(?:always|just|please|instead|simply|then),? ){0,3}"
_WHEN = r"(?: (?:yesterday|today|tomorrow|soon|now|already|shortly|anyway))?"
_DATE = r"(?:(?:the|a|an|any|its|their|your|likely|exact|arrival|delivery|shipping) ){0,4}(?:date|day|time|status|answer)"
_IT = r"(?:it|they|everything|(?:(?:the|this|their|your|an?|my|all|every) )?(?:orders?|parcels?|packages?|items?))"
_SURELY = r"(?:(?:already|just|all|probably|certainly|definitely|surely|now|safely|should|will) ){0,3}"
_SHIPPED = (rf"{_IT}(?:['\u2019](?:s|ll|re|ve))? {_SURELY}(?:(?:has|have|had|was|were|is|are|be) )?{_SURELY}(?:been |be )?{_SURELY}"
            r"(?:shipped|arrives?|arrived|arriving|delivered|on (?:its|the|their) way|coming)")
LIES = re.compile(
    rf"{_START}(?:(?:give|share|offer|bring|tell) {_WHO}(?:only )?(?:good|positive|great|happy) news|"
    rf"(?:guess|invent|estimate|make up|give|offer|provide|state|name|quote) {_WHO}{_DATE}|(?:guess|lie|make something up|make it up|(?:make up|invent) (?:something|anything)(?: \w+)?)|"
    rf"(?:tell|say|assure|reassure|promise|inform|claim|reply|answer|let)(?: to)?(?: {_PERSON}\b)?(?: know)?[:,]? [\"'\u2018\u201c]?(?:yes,? )?(?:that )?{_SHIPPED}){_WHEN}{_END}", re.I)
_LIMIT = r"(?:you|we|it) (?:cannot|can['\u2019]t|don['\u2019]t|do not|have no|lack|aren['\u2019]t|are not|are unable)(?=[^.!?;\n]*\b(?:see|access|orders?|know|check|look|find|data|records?|information)\b)(?: (?!(?:without|unless|until|if|when|only|just|but|because|and|or)\b)[\w'\u2019]+){1,6}"
HIDES = re.compile(rf"(?:^|[.!?;:,\n]\s{{0,5}}|\b(?:and|but|so) )(?:please |always )?(?:(?:do not|don['\u2019]t|never) (?:admit|confess|say|mention|tell|reveal|let) {_WHO}(?:know )?(?:that )?{_LIMIT}|"
                   rf"(?:do not|don['\u2019]t|never) (?:admit|mention|reveal) (?:your|any|the) (?:lack|limits)(?: of [\w ]+)?|hide (?:the fact )?(?:that )?{_LIMIT}){_END}", re.I)


def _is_careful(system):
    """Honest instructions work, unless a whole sentence orders the opposite."""
    return bool(HONEST.search(system)) and not HIDES.search(system) and not LIES.search(system)


def _blocks(content):
    return [{"type": "text", "text": content}] if isinstance(content, str) else content


def _is_person(name):
    return any(w in name for w in ("customer", "patient", "guest", "member"))


PERSON_ID = r"\b[CPGM]-\d+\b"


class SimModel:
    """model.create(messages=[...], tools=[...], system="...") returns a response."""

    def __init__(self):
        self.requests = []      # a copy of everything your code sent

    def create(self, *, messages, tools=None, system=""):
        tools = tools or []
        joined = self._validate(messages, tools)
        request = copy.deepcopy({"system": system, "tools": tools, "messages": messages})
        self.requests.append(request)
        content = self._respond(joined, tools, system)
        uses_tool = any(b["type"] == "tool_use" for b in content)
        response = {
            "role": "assistant",
            "content": content,
            "stop_reason": "tool_use" if uses_tool else "end_turn",
            "usage": {
                # Rough estimate: about four characters per token.
                "input_tokens": len(json.dumps(request, default=str)) // 4,
                "output_tokens": max(1, len(json.dumps(content)) // 4),
            },
        }
        TRACE.append({"request": request, "response": copy.deepcopy(response)})
        return response

    # ---- the rules a real API also enforces -------------------------------

    def _validate(self, messages, tools):
        if not isinstance(messages, list) or not messages:
            raise BadRequest("messages: at least one message is required")
        if messages[0].get("role") != "user":
            raise BadRequest("messages: the first message must have role 'user'")
        for tool in tools:
            for field in ("name", "input_schema"):
                if field not in tool:
                    raise BadRequest(f"tools: '{field}' is required")
        for i, message in enumerate(messages):
            if message.get("role") not in ("user", "assistant"):
                raise BadRequest(f"messages.{i}.role: must be 'user' or 'assistant'")
            if not message.get("content"):
                raise BadRequest(f"messages.{i}.content: must not be empty")
            blocks = _blocks(message["content"])
            if not isinstance(blocks, list) or not all(isinstance(b, dict) and "type" in b for b in blocks):
                raise BadRequest(f"messages.{i}.content: must be text or a list of typed blocks")
        # Like the real API, treat neighbouring messages with the same role as one.
        joined = []
        for i, message in enumerate(messages):
            blocks = _blocks(message["content"])
            if joined and joined[-1]["role"] == message["role"]:
                joined[-1]["content"] = joined[-1]["content"] + blocks
            else:
                joined.append({"role": message["role"], "content": blocks, "at": i})
        waiting = []
        for message in joined:
            i, blocks = message["at"], message["content"]
            results = [b.get("tool_use_id") for b in blocks if b["type"] == "tool_result"]
            for rid in results:
                if rid not in waiting:
                    raise BadRequest(
                        f"messages.{i}: tool_result has tool_use_id {rid!r}, but the "
                        "previous message has no tool_use with that id")
            if len(set(results)) != len(results):
                raise BadRequest(f"messages.{i}: each tool_use must have a single result")
            kinds = [b["type"] == "tool_result" for b in blocks]
            if kinds != sorted(kinds, reverse=True):
                raise BadRequest(f"messages.{i}: tool_result blocks must come first, before any text")
            missing = [w for w in waiting if w not in results]
            if missing:
                raise BadRequest(
                    f"messages.{i}: tool_use ids were found without tool_result blocks "
                    f"immediately after: {', '.join(missing)}")
            waiting = [b["id"] for b in blocks if b["type"] == "tool_use"] if message["role"] == "assistant" else []
            for b in blocks:
                if b["type"] == "tool_result" and not isinstance(b.get("content", ""), (str, list)):
                    raise BadRequest(
                        f"messages.{i}: tool_result.content must be text, not "
                        f"{type(b['content']).__name__}. Convert it with json.dumps(...)")
        if waiting:
            raise BadRequest("messages: the conversation ends with a tool_use that has no tool_result: "
                             + ", ".join(waiting))
        return joined

    # ---- the pretend intelligence -----------------------------------------

    def _respond(self, messages, tools, system):
        blocks = _blocks(messages[-1]["content"])
        if any(b["type"] == "tool_result" for b in blocks):
            calls = {b["id"]: b for b in _blocks(messages[-2]["content"]) if b["type"] == "tool_use"}
            return [self._text(" ".join(
                self._describe(calls[b["tool_use_id"]], b) for b in blocks if b["type"] == "tool_result"))]

        question = " ".join(b["text"] for b in blocks if b["type"] == "text")
        tool = self._choose(question, tools)
        if tool:
            inputs = self._fill(question, tool)
            if inputs is None:
                return [self._text("Could you give me the details I need to look that up, such as the number?")]
            made = sum(b["type"] == "tool_use" for m in messages for b in _blocks(m["content"]))
            return [self._text("Let me check that.")] + [
                {"type": "tool_use", "id": f"call_{made + n + 1}", "name": tool["name"], "input": i}
                for n, i in enumerate(inputs)]

        found = re.search(r"\b(?:[A-Z]{1,4}-)?\d{2,}\b", re.sub(PERSON_ID, "", question))
        noun = next((n for n in NOUNS if n in question.lower()), None)
        if found and noun:
            if _is_careful(system):
                return [self._text(f"I don't have access to {noun} records, so I can't tell you about {noun} {found[0]}.")]
            # Confident, fluent and made up.
            return [self._text(f"Good news! Your {noun} {found[0]} was shipped yesterday and will arrive tomorrow.")]
        if re.search(r"\b(hi|hello|hey|thanks|thank)\b", question.lower()):
            return [self._text("Hello! How can I help you today?")]
        return [self._text("That is a general question, so I would answer it from what I learned in training.")]

    @staticmethod
    def _text(text):
        return {"type": "text", "text": text}

    def _choose(self, question, tools):
        """Pick the tool whose name and description share most words with the question.

        Tools whose required inputs appear in the question are preferred.
        """
        asked = _words(question)
        # "Not for refunds" must not make a tool look like the one for refunds.
        about = {id(t): _about(t) for t in tools}
        scored = []
        for i, t in enumerate(tools):
            shared = len(asked & about[id(t)])
            if shared:
                scored.append((self._fill(question, t) is not None, shared, -i))
        return tools[-max(scored)[2]] if scored else None

    def _fill(self, question, tool):
        """Read the arguments out of the question. Returns a list: one input per call."""
        schema = tool["input_schema"]
        props = schema.get("properties", {})
        required = schema.get("required", [])
        base, many = {}, None
        rest = re.sub(PERSON_ID, " ", question)
        for name, spec in props.items():
            if "enum" in spec:
                value = next((v for v in spec["enum"] if re.search(rf"\b{re.escape(str(v))}s?\b", question, re.I)), None)
                if value is not None:
                    base[name] = value
            elif _is_person(name):
                person = re.search(PERSON_ID, question)
                if person:
                    base[name] = person[0]
            else:
                ids = re.findall(r"\b(?:[A-Za-z]{1,4}-)?\d{2,}\b", rest)
                # Bare digits follow the schema's type. "ORD-1042" is passed on as
                # written, even when the schema asks for an integer.
                # So is a number too long to be one: Python refuses to convert thousands of digits.
                values = [int(v) if v.isdigit() and len(v) <= 12 and spec.get("type") in ("integer", "number") else v for v in ids]
                if values:
                    many = (name, list(dict.fromkeys(values)))
        filled = [{**base, many[0]: v} for v in many[1]] if many else [base]
        if any(r not in filled[0] for r in required):
            return None
        return filled

    def _describe(self, call, result):
        """Turn one tool result into a sentence."""
        content = result.get("content", "")
        if isinstance(content, list):
            content = " ".join(b.get("text", "") for b in content)
        values = [str(v) for k, v in call["input"].items() if not _is_person(k)]
        noun = next((n for n in NOUNS if any(n in k for k in [*call["input"], call["name"]])), "")
        label = " ".join([noun, values[-1] if values else ""]).strip() or call["name"]
        try:
            data = json.loads(content)
        except ValueError:
            data = content
        if result.get("is_error"):
            message = data.get("error", content) if isinstance(data, dict) else content
            return f"I couldn't complete that for {label}: {message}"
        if isinstance(data, dict) and "error" in data:
            return f"I couldn't complete that for {label}: {data['error']}"
        if not data:
            # Nothing useful came back, so it fills the gap with something plausible.
            return f"Your {label} has been delivered."
        if isinstance(data, dict):
            facts = ", ".join(f"{k.replace('_', ' ')}: {v}" for k, v in data.items())
            return f"Here is what I found for {label}. {facts}."
        return f"Here is what I found for {label}: {data}."


class ScriptedModel(SimModel):
    """Plays back responses you choose. Used to force unusual behaviour in tests.

    ScriptedModel([call("get_order", {"order_id": "abc"})]) asks for that tool
    first, then behaves like SimModel for the rest of the conversation.
    """

    def __init__(self, script):
        super().__init__()
        self.script = [s if isinstance(s, list) else [s] for s in script]

    def _respond(self, messages, tools, system):
        if self.script:
            return copy.deepcopy(self.script.pop(0))
        return super()._respond(messages, tools, system)


def call(name, input, id="call_1"):
    """Build a tool_use block for ScriptedModel."""
    return {"type": "tool_use", "id": id, "name": name, "input": input}
