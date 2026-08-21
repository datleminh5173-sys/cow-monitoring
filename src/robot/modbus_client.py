"""Modbus TCP/RTU client for PLC communication."""\n\nclass ModbusClient:\n    def __init__(self, host: str = "127.0.0.1", port: int = 502):\n        self.host = host\n        self.port = port

