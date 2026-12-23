def fit_notes(notes, limit, count):
    """Choose which notes about a patient go into a request."""
    keep = {i for i, note in enumerate(notes) if note["always"]}
    room = limit - sum(count(notes[i]["text"]) for i in keep)
    for i in reversed(range(len(notes))):
        if i in keep:
            continue
        room -= count(notes[i]["text"])
        if room < 0:
            break
        keep.add(i)
    return [notes[i]["text"] for i in sorted(keep)]


if __name__ == "__main__":
    notes = [{"text": "allergic to penicillin", "always": True}, {"text": "had a cold in 2019", "always": False}, {"text": "knee pain since May", "always": False}]
    print(fit_notes(notes, 7, lambda text: len(text.split())))
