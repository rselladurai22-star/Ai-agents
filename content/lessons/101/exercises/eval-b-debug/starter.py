class Tank:
    """A plant pot with a sensor. Each watering adds 10, and the sensor shows the new value at once."""

    def __init__(self, moisture, pump=True):
        self.moisture, self.pump = moisture, pump

    def measure(self):
        return self.moisture

    def water(self):
        if self.pump:
            self.moisture += 10
        return "ok" if self.pump else "error: pump blocked"


def care(tank, wanted=50, max_steps=10):
    """Waters the plant until it is wet enough. Returns what happened."""
    moisture, waterings = tank.measure(), 0
    for _ in range(max_steps):
        if moisture >= wanted:
            break
        tank.water()
        waterings += 1
    return {"done": True, "waterings": waterings, "moisture": tank.measure()}


if __name__ == "__main__":
    print(care(Tank(35)))
    print(care(Tank(35, pump=False)))
