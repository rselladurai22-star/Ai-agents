import your_code as m
from sim_model import SimModel


def test_chosen():
    """Chosen for three different ways of asking"""
    for q in ("Where is order 1042?", "Has 1042 shipped yet?", "When will 1042 arrive?"):
        got = m.chosen(SimModel(), q)
        assert got and 1042 in got[0].values(), (
            f"Not chosen for: {q}. The model looks for the question's words in the name and description. Everything from 'Not for' to the end is left out, so put that last. A description that works: "
            "'Look up one order: whether it has shipped and when it will arrive. Not for refunds.'")


def test_not_chosen():
    """Not chosen for greetings, refunds or opening hours"""
    for q in ("Hello!", "What is your refund policy for 30 days?", "Are you open on 25 December?"):
        got = m.chosen(SimModel(), q)
        assert not got, f"Wrongly chosen for: {q}. The model matched words in the name or description. Only what comes after 'Not for' is left out: 'Do not use it for refunds' still counts as being about refunds. Put what the tool is not for last, and start it with 'Not for'."


def test_names():
    """The tool and its input have names that say what they are"""
    assert m.TOOL["name"] != "lookup", "'lookup' could look up anything."
    assert "id" not in m.TOOL["input_schema"]["properties"], "An id of what? Name the property order_id."
