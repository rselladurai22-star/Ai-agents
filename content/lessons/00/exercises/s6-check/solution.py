class Chat:
    """Remembers a conversation, because the model can't."""

    def __init__(self, model, system):
        self.model = model
        self.messages = [{"role": "system", "content": system}]

    def say(self, text):
        """Send the instructions and everything said so far. Remember the question and the reply."""
        asked = self.messages + [{"role": "user", "content": text}]
        reply = self.model(asked)
        self.messages = asked + [{"role": "assistant", "content": reply}]
        return reply


if __name__ == "__main__":
    chat = Chat(lambda messages: f"I can see {len(messages)} messages.", "Be brief.")
    print(chat.say("Hello"))
    print(chat.say("Hello again"))
