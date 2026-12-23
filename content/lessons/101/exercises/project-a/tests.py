def near(a, b, by=0.005):
    return isinstance(a, (int, float)) and abs(a - b) <= by

import random

import your_code as m
from front_desk import FACTS, PRACTICE, UNSEEN, Writer

WORDS = ["pool", "swim", "kids", "eat", "jam", "car", "park", "the", "night", "towel"]


def _some(rng, options, most):
    return [options[int(rng.random() * len(options))] for _ in range(1 + int(rng.random() * most))]


def _lessons(rng):
    return [(" ".join(_some(rng, WORDS, 4)), topic) for topic in ("pool", "breakfast", "parking") for _ in range(3)]


def _topics():
    """The same 150 cases each time: old messages, a new message and a minimum."""
    rng = random.Random(1)
    return [(_lessons(rng), " ".join(_some(rng, WORDS, 5)), _some(rng, [0.4, 0.55, 0.7, 0.9], 1)[0]) for _ in range(150)]


def _visits():
    """Hotels with their own rules and facts, each with a message."""
    rng, visits = random.Random(2), []
    for _ in range(60):
        rules = [(set(_some(rng, ["wifi", "late", "check", "out"], 3)), f"Rule {i}.") for i in range(3)]
        facts = {t: f"The {t} costs {int(rng.random() * 90)} euros." for t in ("pool", "breakfast", "parking") if rng.random() < 0.7}
        visits.append((_lessons(rng), rules, facts, " ".join(_some(rng, WORDS + ["wifi", "late", "check", "out"], 5)).capitalize() + "?"))
    return visits


SMALL = [("red car", "road"), ("blue car", "road"), ("red apple", "food"), ("sweet apple", "food"), ("the bus", "road"), ("the pear", "food")]


def test_rule():
    """1. A fixed answer comes from the most exact rule"""
    got = m.by_rule("Is late check out possible?"), m.by_rule("When is check out?"), m.by_rule("Is there a spa?")
    assert got[0] and "14" in got[0] and got[1] and "11" in got[1] and got[2] is None, f"Got: {got}"


def test_rule_details():
    """1. The most exact rule is the one with the most words, and a message may consist of these words alone"""
    rules = [({"pool"}, "A long answer about the pool, its times and its towels."), ({"pool", "kids"}, "Until 18.")]
    got = m.by_rule("Pool, kids?", rules), m.by_rule("Wifi?")
    assert got[0] == "Until 18." and got[1] and "room card" in got[1], f"Got: {got}"
    rules = [({"spa"}, "one"), ({"late", "taxi"}, "two")]
    got = m.by_rule("late taxi to the spa", rules), m.by_rule("late taxi to the spa", rules[::-1])
    assert got == ("two", "two"), f"Two words beat one, in any order. Got: {got}"


def test_learn():
    """2. It counts in how many examples of each topic a word occurs"""
    got = m.learn(SMALL)
    assert got and got.get("car") == {"road": 2} and got.get("red") == {"road": 1, "food": 1} or got and "red" not in got and got.get("car") == {"road": 2}, f"Got: {got!r}"


def test_common():
    """2. A word that every topic uses is dropped"""
    got = m.learn(SMALL)
    assert "the" not in got and "red" not in got, f"Both topics use 'the' and 'red'. Got: {sorted(got)}"


def test_topic():
    """2. The words vote for a topic"""
    three = m.learn(SMALL + [("red wine", "drink"), ("cold wine", "drink")])
    got = m.topic_of("A red CAR!", three)
    assert got == "road", f"'red' is shared by three topics and is dropped. 'car' is always road. Got: {got!r}"


def test_unsure():
    """2. With no known word, or no clear winner, the topic is None"""
    model = m.learn(SMALL)
    got = m.topic_of("Bonjour", model), m.topic_of("apple car", model), m.topic_of("apple car", model, 0.5) in ("road", "food")
    assert got == (None, None, True), f"'apple car' has one vote for each topic, so a share of 0.5. Got: {got}"


def test_share():
    """2. A word shares its one vote among its topics"""
    data = [("hot soup", "food"), ("hot soup", "food"), ("hot road", "road"), ("cold tea", "drink")]
    model = m.learn(data)
    got = m.topic_of("hot", model), m.topic_of("hot", model, 0.7)
    assert got == ("food", None), f"'hot' was in 2 food texts and 1 road text, so it is 0.67 for food. Got: {got}"


def test_one_vote():
    """2. A word that was in many messages still has one vote"""
    model = m.learn([("towel", "pool"), ("towel", "pool"), ("towel", "pool"), ("jam", "breakfast")])
    got = m.topic_of("jam towel", model)
    assert got is None, f"One vote for pool and one for breakfast, so there is no clear winner. Got: {got!r}"


def test_mixed_topics():
    """2. 150 mixed messages all get the right topic"""
    names = {"p": "pool", "b": "breakfast", "c": "parking", "-": None}
    for (old, message, minimum), letter in zip(_topics(), "--pb?-cbb--p---p?b------?cp--p---pb-b?--------c-pbc-b-bb------b--b--cc---c-c-b----b-pbbcp--pb----bb--cb-cp-p-cb--?-b--?-b--pp---??--b-----b-b---p-b-c-"):
        if letter == "?":
            continue  # a tie, or so close to the minimum that rounding decides
        got = m.topic_of(message, m.learn(old), minimum)
        assert got == names[letter], f"After learning {old}, the topic of {message!r} with a minimum of {minimum} is {names[letter]}. Got: {got!r}"


def test_draft():
    """3. A draft with an invented number is thrown away, and a new one is asked for"""
    writer = Writer(wrong=2)
    got = m.draft("Parking?", FACTS["parking"], writer)
    assert got and "12" in got and "5 euros" not in got and "lovely" in got and writer.calls == 3, f"The first two drafts hold a 5 that isn't in the fact. Calls: {writer.calls}. Got: {got!r}"


def test_fewer_numbers():
    """3. A draft may leave a number out. It only may not invent one"""
    calls = []
    def short(message, fact):
        calls.append((message, fact))
        return "Breakfast starts at 7."
    got = m.draft("From when?", FACTS["breakfast"], short)
    assert got == "Breakfast starts at 7.", f"7 is in the fact, so the draft is good. Got: {got!r}"
    assert calls == [("From when?", FACTS["breakfast"])], f"The writer needs the message and the fact, once. It got: {calls}"


def test_invented():
    """3. A number is invented if the fact doesn't hold exactly this number"""
    for question, fact, bad in (
        ("How much is parking?", "Parking costs 12 euros a night.", "Parking costs 2 euros a night."),
        ("How much is parking?", "Parking costs 12 euros a night.", "Parking costs 120 euros a night."),
        ("Is breakfast until 11?", "Breakfast is from 7 to 10.", "Yes! Breakfast is from 7 to 11."),
        ("Is breakfast until 11?", "Breakfast is from 7 to 10.", "Yes, until 11."),
        ("When is breakfast?", "Breakfast is from 7 to 10.", "Breakfast is from 8 to 10."),
        ("How much is tea?", "Tea costs 2.5 euros.", "Tea costs 2 euros."),
        ("Is the spa open?", "The spa is closed.", "The spa opens at 9."),
    ):
        texts = iter([bad, fact + " Enjoy!", "too late"])
        got = m.draft(question, fact, lambda message, fact: next(texts))
        assert got == fact + " Enjoy!", f"The fact is {fact!r}. The first draft was {bad!r}, which holds another number, and the second was good. Got: {got!r}"


def test_fallback():
    """3. If no draft is good, the plain fact is used"""
    writer = Writer(wrong=99)
    got = m.draft("Parking?", FACTS["parking"], writer)
    assert got == FACTS["parking"] and writer.calls == 3, f"Calls: {writer.calls}. Got: {got!r}"


def test_tries():
    """3. The number of tries can be changed"""
    writer = Writer(wrong=99)
    m.draft("Parking?", FACTS["parking"], writer, tries=1)
    assert writer.calls == 1, f"Only one try was allowed. Calls: {writer.calls}"


def test_first_good():
    """3. A good draft is used at once"""
    writer = Writer(wrong=0)
    m.draft("Parking?", FACTS["parking"], writer)
    assert writer.calls == 1, f"The first draft was fine, and each call costs money. Calls: {writer.calls}"


def test_order():
    """4. Rules first, then the model, then a person"""
    model, writer = m.learn(PRACTICE), Writer(wrong=0)
    got = [m.handle(text, model, writer) for text in ("What is the wifi password?", "When does breakfast start?", "I lost my passport")]
    assert [g["by"] for g in got] == ["rule", "model", "person"], f"Got: {got}"
    assert all({"by", "topic", "answer"} <= set(g) for g in got), f"Each result has by, topic and answer. topic is None if there is none. Got: {got}"
    assert writer.calls == 1, f"Only the breakfast question needs a written answer. Calls: {writer.calls}"
    assert "7 to 10" in got[1]["answer"] and got[1]["topic"] == "breakfast" and got[2]["answer"] is None, f"Got: {got}"
    got = m.handle("Is there wifi at the pool?", model, writer)
    assert got["by"] == "rule", f"A rule has the answer, even though the model knows the word 'pool'. Got: {got}"


def test_other_rules():
    """4. It uses the rules that it is given"""
    got = m.handle("Do you have a spa?", m.learn(PRACTICE), Writer(0), rules=[({"spa"}, "The spa is closed.")])
    assert got["by"] == "rule" and got["answer"] == "The spa is closed.", f"This hotel has a rule for its spa. Got: {got}"


def test_checked_answer():
    """4. The front desk never passes on an invented number"""
    writer = Writer(wrong=2)
    got = m.handle("When does breakfast start?", m.learn(PRACTICE), writer)
    assert got["by"] == "model" and "5 euros" not in got["answer"] and "lovely" in got["answer"] and writer.calls == 3, f"The first two drafts hold a 5 that isn't in the fact, and the third is good. Calls: {writer.calls}. Got: {got}"
    writer = Writer(wrong=99)
    got = m.handle("When does breakfast start?", m.learn(PRACTICE), writer)
    assert got["answer"] == FACTS["breakfast"] and writer.calls == 3, f"After three bad drafts, the plain fact is the answer. Calls: {writer.calls}. Got: {got}"


def test_other_facts():
    """4. It uses the facts that it is given"""
    writer = Writer(0)
    got = m.handle("When does breakfast start?", m.learn(PRACTICE), writer, facts={"breakfast": "Breakfast is from 6 to 9."})
    assert got["by"] == "model" and "6 to 9" in (got["answer"] or "") and writer.calls == 1, f"This hotel has breakfast from 6 to 9. Calls: {writer.calls}. Got: {got}"


def test_mixed_messages():
    """4. 60 mixed messages are all handled in the right way"""
    for (old, rules, facts, message), wanted in zip(_visits(), [('rule', 'Rule 2.'), ('person', None), ('person', None), ('rule', 'Rule 0.'), ('model', 'You asked: Park late? The parking costs 1 euros.', 'parking'), ('person', None), ('person', None), ('person', None), ('person', None), None, ('rule', 'Rule 2.'), None, ('person', None), ('model', 'You asked: Check kids towel check night? The parking costs 27 euros.', 'parking'), ('person', None), ('model', 'You asked: Car check swim night pool? The pool costs 9 euros.', 'pool'), ('rule', 'Rule 1.'), ('person', None), ('person', None), ('person', None), ('person', None), ('person', None), ('model', 'You asked: Out park out check? The parking costs 24 euros.', 'parking'), ('rule', 'Rule 2.'), ('person', None), ('person', None), ('person', None), ('rule', 'Rule 0.'), ('person', None), ('rule', 'Rule 0.'), ('model', 'You asked: Pool late? The parking costs 9 euros.', 'parking'), ('person', None), None, ('person', None), ('rule', 'Rule 2.'), ('person', None), ('model', 'You asked: Night jam? The breakfast costs 63 euros.', 'breakfast'), ('person', None), ('person', None), ('person', None), ('model', 'You asked: Kids night kids check check? The parking costs 79 euros.', 'parking'), ('rule', 'Rule 1.'), ('person', None), ('rule', 'Rule 1.'), None, ('person', None), ('model', 'You asked: Jam the? The pool costs 86 euros.', 'pool'), ('person', None), ('rule', 'Rule 0.'), ('person', None), ('rule', 'Rule 2.'), ('rule', 'Rule 0.'), ('model', 'You asked: Kids park the check pool? The pool costs 25 euros.', 'pool'), ('person', None), ('person', None), ('rule', 'Rule 2.'), ('person', None), ('model', 'You asked: Wifi eat eat? The breakfast costs 35 euros.', 'breakfast'), ('person', None), ('model', 'You asked: Late eat car? The pool costs 81 euros.', 'pool')]):
        if wanted is None:
            continue  # a tie, where more than one answer is right
        got = m.handle(message, m.learn(old), lambda message, fact: f"You asked: {message} {fact}", rules, facts)
        case = f"handle({message!r}, ...) after learning {old}, with the rules {rules} and the facts {facts}"
        assert got["by"] == wanted[0], f"{case} must be answered by: {wanted[0]}. Got: {got}"
        assert got["answer"] == wanted[1], f"{case} must answer {wanted[1]!r}. Got: {got}"
        assert got["by"] != "model" or got["topic"] == wanted[2], f"{case} has the topic {wanted[2]}. Got: {got}"


def test_no_fact():
    """4. A topic without a fact goes to a person"""
    got = m.handle("Where can I park my car?", m.learn(PRACTICE), Writer(0), facts={})
    assert got["by"] == "person" and got["answer"] is None, f"Without a fact, a text could only be invented. Got: {got}"


def test_score():
    """4. All the unseen messages are handled as they should be"""
    model = m.learn(PRACTICE)
    assert near(m.score(UNSEEN, model, Writer), 1), f"Got: {m.score(UNSEEN, model, Writer)}"
    got = m.score([("What is the wifi password?", "person"), ("Can we swim tonight?", "pool")], model, Writer)
    assert near(got, 0.5), f"One of these two labels is wrong on purpose. Got: {got}"
    got = m.score([("Can we swim tonight?", "parking")], model, Writer)
    assert near(got, 0), f"The front desk says pool, and the label says parking. Got: {got}"
