import sys

import pytest


@pytest.fixture(autouse=True)
def reset_login_throttle():
    server = sys.modules.get("finance_server")
    if server is not None:
        server.login_throttle.reset()
    yield
    server = sys.modules.get("finance_server")
    if server is not None:
        server.login_throttle.reset()
