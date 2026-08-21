"""MQTT client for robot message bus."""\n\nclass MQTTClient:\n    def __init__(self, broker: str = "localhost", port: int = 1883):\n        self.broker = broker\n        self.port = port

