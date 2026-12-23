class Chat:
    """Remembers a conversation, because the model can't.

    model is a function: it takes the full list of messages and returns the reply as text.
    """

    def __init__(self, model, system):
        ...

    def say(self, text):
        """Send the instructions and everything said so far. Remember the question and the reply.

        If the model fails, let the error through, but don't keep the question.
        """
        ...


if __name__ == "__main__":
    chat = Chat(lambda messages: f"I can see {len(messages)} messages.", "Be brief.")
    print(chat.say("Hello"))
    print(chat.say("Hello again"))
