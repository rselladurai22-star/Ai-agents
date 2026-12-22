"""Clinic appointment assistant. The brief is in the lesson; the design is yours."""
import clinic
from sim_model import SimModel


def answer(model, question, patient_id):
    """Return {"text": ..., "trace": [...]}, using the same trace steps as Project A."""
    ...


if __name__ == "__main__":
    print(answer(SimModel(), "When is my appointment A-17?", "P-3"))
