# FreshGuard V1 input and score reliability audit

## Model integrity and class decoding

The protected artifact remains `backend/model/freshguard_v1.joblib` with SHA-256
`6b48dd9135b9835f599f83c7438bc7ad29efb81fa694e453b5030bea3159b2fd`. Its
bundle declares 24 features, 128×128 input, version 1.0, and the 16 classes in
the order enforced by `EXPECTED_CLASSES` in `backend/app/model_loader.py`.
The notebook creates combined fruit/freshness labels and encodes them with
`LabelEncoder`; the saved Random Forest exposes estimator classes 0 through 15.
`predict_image` uses each estimator class index to map `predict_proba` values
back to the corresponding bundled label. The loader rejects a different class
order, estimator type, feature count, or digest.

The model was loaded and exercised locally with the pinned scikit-learn 1.6.1
runtime. The serving requirements pin scikit-learn to that version. This is
important because scikit-learn does not support loading persisted estimators
across different library versions; see its [model persistence guidance](https://scikit-learn.org/stable/model_persistence.html).

## Training and inference preprocessing parity

Notebook cell 11 and `backend/app/services/image_processor.py` use the same
operations and parameters:

1. Decode with Pillow and convert to RGB.
2. Resize to `(128, 128)` with Pillow's default resize filter.
3. Convert with `cv2.COLOR_RGB2HSV`.
4. Calculate three 8-bin histograms in H, S, V order, over `[0, 180]`,
   `[0, 256]`, and `[0, 256]` respectively.
5. Normalize each histogram with OpenCV defaults, flatten, concatenate, and
   return 24 `float32` values.

Neither path applies EXIF rotation, cropping, alpha compositing rules beyond
Pillow's RGB conversion, or an additional scaler. The browser preview may be
visually scaled for display, but the preview pixels are not used for inference.

Streamlit's upload and camera widgets both return file-like image objects. The
interface reads each source's bytes and passes them through the same
`predict_streamlit_upload` → `predict_image` →
`extract_hsv_features_from_bytes` path. A regression test compares the feature
vectors for identical byte content supplied through upload and camera-shaped
file objects. The FastAPI endpoint still calls the same `predict_image`
service.

## Investigation of the reported red-apple result

The reported ranking was Apple Rotten 26.0%, Pomegranate Rotten 22.0%, and
Strawberry Fresh 11.5%. The leading result was only 4 percentage points above
the runner-up. The original image bytes were not present in the repository or
attached to this audit, so that individual request cannot be reproduced here.

No preprocessing, decoding, or class-index mismatch was found in the local
implementation. V1 uses color histograms only; it does not model fruit shape,
texture, context, or internal condition. Similar red HSV distributions and
differences in lighting, background, framing, or camera encoding can therefore
produce overlapping classes. The evidence supports treating this example as a
weakly separated visual ranking, not as proof that the fruit is rotten and not
as proof of a software defect. The model and its predictions are unchanged.

## Probability and validation limits

`RandomForestClassifier.predict_proba` outputs are class probability estimates;
they are not automatically calibrated probabilities of correctness. The
[scikit-learn calibration guide](https://scikit-learn.org/stable/modules/calibration.html)
describes calibration as a separate property that must be assessed from
predictions on labeled data.

The notebook contains code for a stratified validation split and validation
error analysis, but the source dataset is fetched remotely and is not stored in
this repository. The saved model bundle contains aggregate test accuracy and
macro-F1 values only. It does not contain validation or test prediction arrays,
per-class calibration statistics, or calibration curves. The notebook's final
cell refits the chosen estimator on train plus validation before the held-out
test evaluation, so the validation split cannot be used to calibrate that
final fitted artifact as though it were independent data. No calibration
evaluation or uncertainty cutoff can be justified from the local artifacts.

The UI therefore calls the predicted class value an **uncalibrated model
probability** and displays the percentage-point gap between the two leading
classes as a descriptive comparison. It does not turn that gap into a
thresholded certainty label. A smaller gap means less separation in the model
ranking. The 16 returned values and all inference behavior remain unchanged.

FreshGuard only estimates visible surface color. It cannot detect internal
spoilage, pathogens, toxins, or certify food safety.
