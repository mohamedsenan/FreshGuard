"""FreshGuard AI interface for Streamlit Community Cloud."""

from __future__ import annotations

from io import BytesIO
import hashlib
import sys
import warnings
from pathlib import Path

import streamlit as st
from PIL import Image, UnidentifiedImageError


ROOT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = ROOT_DIR / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.model_loader import EXPECTED_CLASSES, load_model_bundle  # noqa: E402
from app.services.image_processor import ImageProcessingError  # noqa: E402
from app.streamlit_adapter import (  # noqa: E402
    UploadTooLargeError,
    predict_streamlit_upload,
)


st.set_page_config(
    page_title="FreshGuard AI · Produce Freshness",
    page_icon="🍃",
    layout="wide",
    initial_sidebar_state="collapsed",
)

st.markdown(
    """
    <style>
      .stApp { background: #F8F7F4; color: #112A1F; }
      [data-testid="stHeader"] { background: rgba(248,247,244,.92); }
      .block-container { max-width: 1120px; padding-top: 2.2rem; padding-bottom: 3rem; }
      h1, h2, h3 { color: #112A1F; }
      h1 { font-family: Georgia, serif !important; letter-spacing: -.035em; }
      p, label, button { font-family: Arial, sans-serif; }
      [data-testid="stFileUploader"] section { border: 1.5px dashed #C9D4C3; border-radius: 18px; background: #FBFCFA; }
      [data-testid="stMetric"] { border: 1px solid #E4E2DC; border-radius: 16px; background: white; padding: 16px 18px; }
      [data-testid="stMetricLabel"] { color: #53665A; }
      .fg-kicker { color: #4D7C0F; font-size: .76rem; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
      .fg-card { border: 1px solid #E4E2DC; background: white; border-radius: 18px; padding: 1.15rem 1.3rem; }
      .fg-disclaimer { color: #647269; font-size: .83rem; }
      div.stButton > button[kind="primary"] { min-height: 46px; border-radius: 12px; font-weight: 700; }
      @media (max-width: 700px) { .block-container { padding: 1.2rem 1rem 2rem; } }
    </style>
    """,
    unsafe_allow_html=True,
)

MAX_UPLOAD_BYTES = 10 * 1024 * 1024


@st.cache_resource(show_spinner=False)
def get_model_bundle() -> dict:
    """Load and integrity-check the immutable V1 artifact once per app process."""
    return load_model_bundle()


def _safe_preview(image_bytes: bytes) -> Image.Image:
    """Decode a bounded preview, converting Pillow decompression warnings to errors."""
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(BytesIO(image_bytes)) as source:
                source.load()
                preview = source.convert("RGB")
                preview.thumbnail((1400, 1000))
                return preview
    except (
        UnidentifiedImageError,
        OSError,
        ValueError,
        Image.DecompressionBombError,
        Image.DecompressionBombWarning,
    ) as exc:
        raise ImageProcessingError(
            "This file could not be opened as a supported image. Try a JPEG, PNG, WebP, BMP, GIF, or TIFF file."
        ) from exc


def _render_probabilities(result: dict) -> None:
    probabilities = result["class_probabilities"]
    ranked = sorted(probabilities.items(), key=lambda item: item[1], reverse=True)
    st.markdown("#### Most likely classes")
    for class_name, probability in ranked[:3]:
        st.progress(
            float(probability),
            text=f"{class_name.replace('_', ' ').title()} · {probability:.1%}",
        )
    with st.expander(f"View all {len(EXPECTED_CLASSES)} class probabilities"):
        columns = st.columns(2)
        for index, (class_name, probability) in enumerate(ranked):
            with columns[index % 2]:
                st.progress(
                    float(probability),
                    text=f"{class_name.replace('_', ' ').title()} · {probability:.1%}",
                )


st.markdown('<div class="fg-kicker">Visual produce triage · Model V1</div>', unsafe_allow_html=True)
st.title("A clearer look at fruit freshness.")
st.write(
    "Upload a photo of one fruit to see its predicted freshness and the full "
    "probability distribution across FreshGuard’s 16 supported classes."
)

left, right = st.columns([1.05, 0.95], gap="large", vertical_alignment="top")
with left:
    st.markdown("### Add a fruit photo")
    uploaded = st.file_uploader(
        "Choose or drop one image",
        type=["jpg", "jpeg", "png", "webp", "bmp", "gif", "tif", "tiff"],
        max_upload_size=10,
        help="JPEG, PNG, WebP, BMP, GIF, or TIFF · up to 10 MiB.",
    )
    preview = None
    image_bytes = b""
    if uploaded is not None:
        image_bytes = uploaded.getvalue()
        upload_fingerprint = hashlib.sha256(image_bytes).hexdigest()
        if st.session_state.get("freshguard_upload_fingerprint") != upload_fingerprint:
            st.session_state["freshguard_upload_fingerprint"] = upload_fingerprint
            st.session_state.pop("freshguard_result", None)
            st.session_state.pop("freshguard_error", None)
        if len(image_bytes) > MAX_UPLOAD_BYTES:
            st.error("This image exceeds the 10 MiB upload limit. Choose a smaller image.")
        else:
            try:
                preview = _safe_preview(image_bytes)
                st.image(preview, caption=uploaded.name, width="stretch")
                st.caption(f"{preview.width} × {preview.height} px · {len(image_bytes) / (1024 * 1024):.2f} MiB")
            except ImageProcessingError as exc:
                st.error(str(exc))
    else:
        st.session_state.pop("freshguard_upload_fingerprint", None)
        st.session_state.pop("freshguard_result", None)
        st.session_state.pop("freshguard_error", None)

    can_analyze = uploaded is not None and preview is not None and len(image_bytes) <= MAX_UPLOAD_BYTES
    analyze = st.button(
        "Analyze freshness",
        type="primary",
        icon="🍃",
        use_container_width=True,
        disabled=not can_analyze,
    )
    st.caption("For the clearest estimate, center one fruit in even light against a simple background.")

with right:
    st.markdown("### Your result")
    if analyze and can_analyze:
        try:
            with st.spinner("Loading the verified model and analyzing your image…"):
                bundle = get_model_bundle()
                result = predict_streamlit_upload(bundle, image_bytes, MAX_UPLOAD_BYTES)
            st.session_state["freshguard_result"] = result
            st.session_state.pop("freshguard_error", None)
        except UploadTooLargeError:
            st.session_state["freshguard_error"] = "This image exceeds the 10 MiB upload limit."
        except ImageProcessingError as exc:
            st.session_state["freshguard_error"] = str(exc)
        except Exception:
            st.session_state["freshguard_error"] = (
                "FreshGuard could not complete this analysis. Please try another image or try again shortly."
            )

    if st.session_state.get("freshguard_error"):
        st.error(st.session_state["freshguard_error"])
    elif result := st.session_state.get("freshguard_result"):
        freshness = result["freshness"].title()
        with st.container(border=True):
            st.markdown(f"#### {result['fruit'].title()} · {freshness}")
            st.caption(f"Predicted class: `{result['class_name']}` · Model v{result['model_version']}")
        metric_left, metric_right = st.columns(2)
        metric_left.metric("Freshness", freshness)
        metric_right.metric("Confidence", f"{result['confidence']:.1%}")
        _render_probabilities(result)
    else:
        st.info("Your classification and confidence will appear here after analysis.")

st.divider()
st.markdown(
    '<p class="fg-disclaimer">FreshGuard estimates visible surface color only. It cannot detect internal spoilage, pathogens, or toxins, and it is not a food-safety certification.</p>',
    unsafe_allow_html=True,
)
