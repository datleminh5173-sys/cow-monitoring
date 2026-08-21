"""Gateway for communicating with the robot controller."""\n\nclass RobotGateway:\n    def send_command(self, command) -> bool:\n        raise NotImplementedError("Robot gateway not configured")

