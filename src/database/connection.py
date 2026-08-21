"""Database connection and session management."""

from __future__ import annotations
from pathlib import Path

# SQLAlchemy will be configured when backend is set up
DB_URL_DEFAULT = 'sqlite:///./cow_monitoring.db'


class DatabaseConnection:
    def __init__(self, url: str = DB_URL_DEFAULT):
        self.url = url
        self._engine = None
        self._session_factory = None

    def connect(self):
        from sqlalchemy import create_engine
        from sqlalchemy.orm import sessionmaker
        self._engine = create_engine(self.url, echo=False)
        self._session_factory = sessionmaker(bind=self._engine)

    def get_session(self):
        if self._session_factory is None:
            self.connect()
        return self._session_factory()

