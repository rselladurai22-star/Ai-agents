class Chat:
    """Remembers a conversation, because the model can't."""

    def __init__(self, model, system):
        self.model = model
        self.messages = [{"role": "system", "content": system}]

    def say(self, text):
        """Send the instructions and everything said so far. Remember the question and the reply."""
        asked = ___
        reply = self.model(___)
        self.messages = ___
        return ___


if __name__ == "__main__":
    chat = Chat(lambda messages: f"I can see {len(messages)} messages.", "Be brief.")
    print(chat.say("Hello"))
    print(chat.say("Hello again"))
