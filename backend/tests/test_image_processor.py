from __future__ import annotations

import cv2
import numpy as np
from PIL import Image

from app.services.image_processor import extract_hsv_features


def test_hsv_features_match_notebook_cell_11_operations():
    y, x = np.mgrid[0:73, 0:91]
    rgba = np.stack(
        (
            (x * 3) % 256,
            (y * 5) % 256,
            ((x + y) * 2) % 256,
            np.full_like(x, 173),
        ),
        axis=-1,
    ).astype(np.uint8)
    image = Image.fromarray(rgba)

    resized = image.convert("RGB").resize((128, 128))
    rgb = np.array(resized)
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    expected_parts = []
    ranges = ([0, 180], [0, 256], [0, 256])
    for channel in range(3):
        hist = cv2.calcHist([hsv], [channel], None, [8], ranges[channel])
        hist = cv2.normalize(hist, hist).flatten()
        expected_parts.extend(hist)
    expected = np.asarray(expected_parts, dtype=np.float32)

    actual = extract_hsv_features(image)

    assert actual.shape == (24,)
    assert actual.dtype == np.float32
    np.testing.assert_array_equal(actual, expected)
