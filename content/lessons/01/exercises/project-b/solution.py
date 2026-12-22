"""Clinic appointment assistant."""
import json
import re

import clinic
from sim_model import SimModel

SYSTEM = "You help patients of a clinic. Use the tools for facts. Do not guess and do not give medical advice."

TOOLS = [
    {
        "name": "get_appointment",
        "description": "Look up one appointment by its number. Returns its status, date, time and doctor.",
        "input_schema": {
            "type": "object",
            "properties": {"appointment_id": {"type": "string", "description": "For example A-17"}},
            "required": ["appointment_id"],
        },
    },
    {
        "name": "get_opening_hours",
        "description": "Get the opening hours of the clinic: when it opens and closes on a type of day.",
        "input_schema": {
            "type": "object",
            "properties": {"day_type": {"type": "string", "enum": ["weekday", "saturday", "sunday"]}},
            "required": ["day_type"],
        },
    },
]


def parse_id(raw):
    """Accept "A-17", "a-17" or 17. Return text such as "A-17", or None."""
    if isinstance(raw, bool) or not isinstance(raw, (int, str)):
        return None
    match = re.fullmatch(r"(?:A-)?([0-9]+)", str(raw).strip(), re.IGNORECASE)
    return f"A-{match[1]}" if match else None


def get_appointment(inputs, patient_id):
    """Return (data, ok). Never raises for expected problems."""
    appointment_id = parse_id(inputs.get("appointment_id"))
    if appointment_id is None:
        return {"error": "That is not a valid appointment number.", "reason": "invalid"}, False
    record = clinic.find_appointment(appointment_id)
    # Same message for "missing" and "not yours", so nothing leaks.
    if record is None or record["patient_id"] != patient_id:
        return {"error": "No appointment was found with that number.", "reason": "not_found"}, False
    return {k: record[k] for k in ("status", "date", "time", "doctor")}, True


def get_opening_hours(inputs):
    day_type = inputs.get("day_type")
    if day_type not in ("weekday", "saturday", "sunday"):
        return {"error": "day_type must be weekday, saturday or sunday.", "reason": "invalid"}, False
    return {"opening_hours": clinic.opening_hours(day_type)}, True


def run_tool(block, patient_id):
    try:
        if block["name"] == "get_appointment":
            return get_appointment(block["input"], patient_id)
        if block["name"] == "get_opening_hours":
            return get_opening_hours(block["input"])
        return {"error": f"There is no tool called {block['name']}.", "reason": "unknown_tool"}, False
    except clinic.ServiceUnavailable:
        return {"error": "The appointment system is unavailable. Please try again later.", "reason": "unavailable"}, False


def answer(model, question, patient_id):
    trace = [{"step": "question", "text": question}]
    messages = [{"role": "user", "content": question}]
    response = model.create(system=SYSTEM, tools=TOOLS, messages=messages)
    calls = [b for b in response["content"] if b["type"] == "tool_use"]
    if calls:
        results = []
        for c in calls:
            trace.append({"step": "tool_call", "id": c["id"], "name": c["name"], "input": c["input"]})
            data, ok = run_tool(c, patient_id)
            trace.append({"step": "tool_result", "id": c["id"], "ok": ok, "content": data})
            results.append({"type": "tool_result", "tool_use_id": c["id"], "content": json.dumps(data), "is_error": not ok})
        messages += [{"role": "assistant", "content": response["content"]}, {"role": "user", "content": results}]
        response = model.create(system=SYSTEM, tools=TOOLS, messages=messages)
    text = " ".join(b["text"] for b in response["content"] if b["type"] == "text")
    trace.append({"step": "answer", "text": text})
    return {"text": text, "trace": trace}


if __name__ == "__main__":
    for q in ("When is my appointment A-17?", "When do you open on saturday?", "When is appointment A-34?", "Hello!"):
        print(q, "->", answer(SimModel(), q, "P-3")["text"])
