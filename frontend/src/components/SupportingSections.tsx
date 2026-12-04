import {
  Camera,
  Cpu,
  Eye,
  FlaskConical,
  Layers,
  ShieldAlert,
  SlidersHorizontal,
  SunMedium,
} from 'lucide-react';

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Upload or Capture',
    description:
      'Submit a clear produce photo up to 10 MiB. The backend decodes the image into RGB and resizes it to a standardized 128×128 frame.',
    icon: Camera,
  },
  {
    step: '02',
    title: 'HSV Feature Extraction',
    description:
      'OpenCV converts RGB pixels to HSV color space and computes an 8-bin normalized histogram per channel, forming a 24-element float32 vector.',
    icon: SlidersHorizontal,
  },
  {
    step: '03',
    title: 'Random Forest Inference',
    description:
      'The fixed FreshGuard V1 Random Forest model scores all 16 fruit-freshness classes and returns the top prediction with calibrated probabilities.',
    icon: Cpu,
  },
];

const SUPPORTED_FRUITS = [
  { name: 'Apple', classes: 'apple_fresh · apple_rotten', note: 'Pome fruit' },
  { name: 'Banana', classes: 'banana_fresh · banana_rotten', note: 'Tropical' },
  { name: 'Grape', classes: 'grape_fresh · grape_rotten', note: 'Cluster berry' },
  { name: 'Guava', classes: 'guava_fresh · guava_rotten', note: 'Tropical' },
  { name: 'Jujube', classes: 'jujube_fresh · jujube_rotten', note: 'Stone fruit' },
  { name: 'Orange', classes: 'orange_fresh · orange_rotten', note: 'Citrus' },
  { name: 'Pomegranate', classes: 'pomegranate_fresh · pomegranate_rotten', note: 'Berry / Aril' },
  { name: 'Strawberry', classes: 'strawberry_fresh · strawberry_rotten', note: 'Aggregate' },
];

const LIMITATIONS = [
  {
    icon: Eye,
    title: 'Surface-only visual inspection',
    description:
      'HSV color histograms evaluate external pixel color distributions only. They cannot detect internal bruising, core rot, mold inside a peel, toxins, or microbial contamination.',
  },
  {
    icon: ShieldAlert,
    title: 'Not a food-safety guarantee',
    description:
      'Model outputs are probabilistic estimates and must not be used as a substitute for human judgment, sensory inspection, or laboratory food-safety testing.',
  },
  {
    icon: SunMedium,
    title: 'Sensitive to lighting and framing',
    description:
      'Strong colored lighting, harsh shadows, reflections, or busy backgrounds can shift HSV histograms and lower prediction accuracy.',
  },
  {
    icon: Layers,
    title: 'Closed 16-class vocabulary',
    description:
      'The V1 classifier only recognizes the 8 supported fruits in fresh or rotten states. Any other fruit or non-produce image will still be mapped to one of those 16 classes.',
  },
];

export function SupportingSections() {
  return (
    <div className="space-y-20 pb-20">
      {/* How It Works */}
      <section
        id="how-it-works"
        aria-labelledby="how-it-works-heading"
        className="scroll-mt-24 border-t border-[#E4E2DC] pt-16"
      >
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-medium uppercase tracking-widest text-[#4D7C0F]">
            Pipeline Architecture
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#112A1F] sm:text-4xl"
          >
            How FreshGuard AI evaluates produce
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#112A1F]/70">
            Every prediction runs live against the FastAPI inference service using a
            deterministic, inspectable computer-vision pipeline.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="flex flex-col justify-between rounded-2xl border border-[#E4E2DC] bg-white p-6"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#4D7C0F]">
                      STEP {item.step}
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F2F0EA] text-[#112A1F]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </div>
                  <h3 className="mt-5 font-serif text-xl font-medium text-[#112A1F]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#112A1F]/70">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Supported Fruits */}
      <section
        id="supported-fruits"
        aria-labelledby="supported-fruits-heading"
        className="scroll-mt-24 border-t border-[#E4E2DC] pt-16"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-medium uppercase tracking-widest text-[#4D7C0F]">
              16 Trained Classes
            </p>
            <h2
              id="supported-fruits-heading"
              className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#112A1F] sm:text-4xl"
            >
              Supported fruits
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#112A1F]/70">
              FreshGuard V1 classifies eight produce varieties, each modeled across
              both <span className="font-medium text-[#112A1F]">fresh</span> and{' '}
              <span className="font-medium text-[#112A1F]">rotten</span> visual states.
            </p>
          </div>
          <span className="inline-flex w-fit items-center rounded-full border border-[#E4E2DC] bg-white px-3.5 py-1.5 font-mono text-xs text-[#112A1F]/75">
            8 Fruits × 2 States = 16 Classes
          </span>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SUPPORTED_FRUITS.map((fruit, index) => (
            <div
              key={fruit.name}
              className="rounded-xl border border-[#E4E2DC] bg-white p-5 transition-colors hover:border-[#1E4634]/35"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] text-[#112A1F]/45">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="rounded-md bg-[#F2F0EA] px-2 py-0.5 text-[11px] font-medium text-[#112A1F]/70">
                  {fruit.note}
                </span>
              </div>
              <h3 className="mt-3 font-serif text-xl font-medium text-[#112A1F]">
                {fruit.name}
              </h3>
              <p className="mt-2 font-mono text-[11px] text-[#112A1F]/55">
                {fruit.classes}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* About & Honest Limitations */}
      <section
        id="limitations"
        aria-labelledby="limitations-heading"
        className="scroll-mt-24 border-t border-[#E4E2DC] pt-16"
      >
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* About FreshGuard AI */}
          <div className="lg:col-span-5">
            <p className="font-mono text-xs font-medium uppercase tracking-widest text-[#4D7C0F]">
              About &amp; Transparency
            </p>
            <h2
              id="limitations-heading"
              className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#112A1F]"
            >
              Built for transparent visual triage
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#112A1F]/75">
              FreshGuard AI pairs a lightweight scikit-learn Random Forest classifier
              with a 24-feature HSV histogram extractor. Rather than hiding uncertainty
              behind a black-box score, the interface surfaces the full probability
              distribution across classes so operators can see when a prediction is
              decisive versus ambiguous.
            </p>

            <div className="mt-6 rounded-2xl border border-[#D9E5D6] bg-[#F2F7F0] p-5">
              <div className="flex items-center gap-2.5 text-[#163829]">
                <FlaskConical className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Fixed V1 Inference Contract
                </span>
              </div>
              <dl className="mt-3 space-y-2 text-xs text-[#163829]/85">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#163829]/65">Feature Vector</dt>
                  <dd className="font-mono font-medium">24 float32 HSV bins</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#163829]/65">Input Frame</dt>
                  <dd className="font-mono font-medium">128 × 128 RGB</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#163829]/65">Artifact Integrity</dt>
                  <dd className="font-mono font-medium">SHA-256 verified</dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Honest Model Limitations */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-[#E4E2DC] bg-white p-6 sm:p-8">
              <h3 className="font-serif text-xl font-medium text-[#112A1F]">
                Honest model limitations
              </h3>
              <p className="mt-1.5 text-sm text-[#112A1F]/65">
                Understand what visual classification can and cannot determine before
                acting on a result.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
                {LIMITATIONS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="space-y-2">
                      <div className="flex items-center gap-2 text-[#112A1F]">
                        <Icon className="h-4 w-4 shrink-0 text-[#4D7C0F]" aria-hidden="true" />
                        <h4 className="text-sm font-semibold">{item.title}</h4>
                      </div>
                      <p className="text-xs leading-relaxed text-[#112A1F]/70">
                        {item.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
