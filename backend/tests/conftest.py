from __future__ import annotations

from io import BytesIO
from pathlib import Path
import sys

import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.main import app


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def synthetic_png() -> bytes:
    """Deterministic synthetic input for technical API checks, not accuracy."""
    y, x = np.mgrid[0:128, 0:128]
    rgba = np.stack(
        (
            (x * 2) % 256,
            (y * 2) % 256,
            ((x + y) * 2) % 256,
            np.full_like(x, 255),
        ),
        axis=-1,
    ).astype(np.uint8)
    stream = BytesIO()
    Image.fromarray(rgba).save(stream, format="PNG")
    return stream.getvalue()
