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
    ERROR_STATE_KEY,
    RESULT_STATE_KEY,
    UploadTooLargeError,
    clear_prediction_state,
    predict_streamlit_upload,
    read_streamlit_image_bytes,
    synchronize_prediction_state,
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
      .block-container { max-width: 1160px; padding-top: 1.6rem; padding-bottom: 3rem; }
      h1, h2, h3 { color: #112A1F; }
      h1, h2, h3 { font-family: Georgia, serif !important; letter-spacing: -.025em; }
      p, label, button { font-family: Arial, sans-serif; }
      [data-testid="stFileUploader"] section { border: 1.5px dashed #C9D4C3; border-radius: 18px; background: #FBFCFA; }
      [data-testid="stMetric"] { border: 1px solid #E4E2DC; border-radius: 16px; background: white; padding: 16px 18px; }
      [data-testid="stMetricLabel"] { color: #53665A; }
      .fg-kicker { color: #4D7C0F; font-size: .72rem; font-weight: 700; letter-spacing: .15em; text-transform: uppercase; }
      .fg-brand { color: #112A1F; font-family: Georgia, serif; font-size: 1.15rem; font-weight: 600; letter-spacing: -.02em; }
      .fg-subbrand { color: #647269; font-size: .67rem; letter-spacing: .13em; text-transform: uppercase; }
      .fg-note { color: #647269; font-size: .84rem; line-height: 1.55; }
      .fg-result-label { display: inline-block; border: 1px solid #D9E5D6; border-radius: 999px; background: #F2F7F0; color: #163829; padding: .3rem .65rem; font-size: .72rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
      div.stButton > button[kind="primary"] { min-height: 46px; border-radius: 12px; font-weight: 700; }
      @media (max-width: 700px) { .block-container { padding: 1.2rem 1rem 2rem; } }
    </style>
    """,
    unsafe_allow_html=True,
)

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
UPLOAD_WIDGET_KEY = "freshguard_upload_source"
CAMERA_WIDGET_KEY = "freshguard_camera_source"
INPUT_MODE_KEY = "freshguard_input_mode"
INPUT_GENERATION_KEY = "freshguard_input_generation"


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
    st.markdown("#### Leading model scores")
    for class_name, probability in ranked[:3]:
        st.progress(
            float(probability),
            text=f"{class_name.replace('_', ' ').title()} · {probability:.1%}",
        )
    if len(ranked) > 1:
        gap = (ranked[0][1] - ranked[1][1]) * 100
        st.caption(
            f"{ranked[0][0].replace('_', ' ').title()} is {gap:.1f} percentage points "
            f"above {ranked[1][0].replace('_', ' ').title()}. A smaller gap means "
            "the leading classes are less separated; this is a descriptive comparison, "
            "not a calibrated uncertainty threshold."
        )
    with st.expander(f"View all {len(EXPECTED_CLASSES)} class probabilities"):
        columns = st.columns(2)
        for index, (class_name, probability) in enumerate(ranked):
            with columns[index % 2]:
                st.progress(
                    float(probability),
                    text=f"{class_name.replace('_', ' ').title()} · {probability:.1%}",
                )


def _clear_image_inputs() -> None:
    """Clear both widget buffers and every prediction derived from them."""
    st.session_state[INPUT_GENERATION_KEY] = (
        st.session_state.get(INPUT_GENERATION_KEY, 0) + 1
    )
    clear_prediction_state(st.session_state)


brand, model_tag = st.columns([1, 1], vertical_alignment="center")
with brand:
    st.markdown('<div class="fg-brand">FreshGuard <span style="color:#4D7C0F">AI</span></div>', unsafe_allow_html=True)
    st.markdown('<div class="fg-subbrand">Visual produce triage</div>', unsafe_allow_html=True)
with model_tag:
    st.markdown(
        '<div style="text-align:right"><span class="fg-result-label">Fixed model · V1</span></div>',
        unsafe_allow_html=True,
    )

st.divider()
st.markdown('<div class="fg-kicker">Appearance-based classification</div>', unsafe_allow_html=True)
st.title("A measured look at fruit freshness.")
st.write(
    "Choose a photo or capture one with your camera. FreshGuard compares its "
    "visible color pattern with 16 trained fruit and freshness classes."
)

left, right = st.columns([1.05, 0.95], gap="large", vertical_alignment="top")
with left:
    st.markdown("### Choose an image")
    input_mode = st.segmented_control(
        "Image source",
        options=["upload", "camera"],
        default="upload",
        format_func=lambda value: "Upload photo" if value == "upload" else "Take photo",
        key=INPUT_MODE_KEY,
        width="stretch",
    )

    if input_mode == "camera":
        source = st.camera_input(
            "Take a photo",
            key=f"{CAMERA_WIDGET_KEY}_{st.session_state.get(INPUT_GENERATION_KEY, 0)}",
            help="Allow camera access when your browser asks. Use Upload photo if no camera is available.",
            resolution="720p",
            width="stretch",
        )
        st.caption(
            "Use the camera's Retake control to try again. If access is denied or no camera is available, switch to Upload photo."
        )
        source_label = "camera"
    else:
        source = st.file_uploader(
            "Choose or drop one image",
            type=["jpg", "jpeg", "png", "webp", "bmp", "gif", "tif", "tiff"],
            max_upload_size=10,
            key=f"{UPLOAD_WIDGET_KEY}_{st.session_state.get(INPUT_GENERATION_KEY, 0)}",
            help="JPEG, PNG, WebP, BMP, GIF, or TIFF · up to 10 MiB.",
        )
        source_label = "upload"

    preview = None
    image_bytes = b""
    if source is not None:
        image_bytes = read_streamlit_image_bytes(source)
        image_fingerprint = hashlib.sha256(image_bytes).hexdigest()
        synchronize_prediction_state(
            st.session_state, (source_label, image_fingerprint)
        )
        if len(image_bytes) > MAX_UPLOAD_BYTES:
            st.error("This image exceeds the 10 MiB upload limit. Choose a smaller image.")
        else:
            try:
                preview = _safe_preview(image_bytes)
                source_name = getattr(source, "name", "Camera capture")
                st.image(preview, caption=source_name, width="stretch")
                st.caption(
                    f"Preview · {preview.width} × {preview.height} px · "
                    f"{len(image_bytes) / (1024 * 1024):.2f} MiB"
                )
            except ImageProcessingError as exc:
                st.error(str(exc))
    else:
        synchronize_prediction_state(st.session_state, None)

    can_analyze = source is not None and preview is not None and len(image_bytes) <= MAX_UPLOAD_BYTES
    action, clear = st.columns([3, 1], vertical_alignment="center")
    with action:
        analyze = st.button(
            "Analyze image",
            type="primary",
            use_container_width=True,
            disabled=not can_analyze,
        )
    with clear:
        st.button(
            "Clear photo",
            on_click=_clear_image_inputs,
            use_container_width=True,
            disabled=source is None,
        )
    st.markdown(
        '<p class="fg-note">For a useful comparison, center one fruit in even, neutral light. Capture never starts analysis automatically.</p>',
        unsafe_allow_html=True,
    )

with right:
    st.markdown("### Your result")
    if analyze and can_analyze:
        try:
            with st.spinner("Verifying the model and analyzing the image…"):
                bundle = get_model_bundle()
                result = predict_streamlit_upload(bundle, image_bytes, MAX_UPLOAD_BYTES)
            st.session_state[RESULT_STATE_KEY] = result
            st.session_state.pop(ERROR_STATE_KEY, None)
        except UploadTooLargeError:
            st.session_state[ERROR_STATE_KEY] = "This image exceeds the 10 MiB upload limit."
        except ImageProcessingError as exc:
            st.session_state[ERROR_STATE_KEY] = str(exc)
        except Exception:
            st.session_state[ERROR_STATE_KEY] = (
                "FreshGuard could not complete this analysis. Please try another image or try again shortly."
            )

    if st.session_state.get(ERROR_STATE_KEY):
        st.error(st.session_state[ERROR_STATE_KEY])
    elif result := st.session_state.get(RESULT_STATE_KEY):
        freshness = result["freshness"].title()
        with st.container(border=True):
            st.markdown("<span class='fg-kicker'>Leading model label</span>", unsafe_allow_html=True)
            st.markdown(f"### {result['fruit'].title()} · {freshness}")
            st.caption(f"Class: `{result['class_name']}` · Model V{result['model_version']}")
        metric_left, metric_right = st.columns(2)
        metric_left.metric("Predicted class", freshness)
        metric_right.metric("Top-class model probability", f"{result['confidence']:.1%}")
        st.caption(
            "This is an uncalibrated model probability, not a calibrated chance that the label is correct."
        )
        _render_probabilities(result)
    else:
        st.info("Your predicted class and model probability will appear here after analysis.")
        st.markdown(
            '<p class="fg-note">The model compares visible color only. It cannot inspect internal spoilage or determine whether food is safe to eat.</p>',
            unsafe_allow_html=True,
        )

st.divider()
st.markdown(
    '<p class="fg-note">FreshGuard provides a visual estimate from surface color. It cannot detect internal spoilage, pathogens, or toxins and is not a food-safety certification.</p>',
    unsafe_allow_html=True,
)
