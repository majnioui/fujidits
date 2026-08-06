import { FILM_SIMS } from "../lib/filmsims";

const FAQ = [
  {
    q: "Is FUJIDITS free?",
    a: "Yes. Every film simulation and tool is free, with no accounts, watermarks or usage tiers.",
  },
  {
    q: "Are my photos uploaded to a server?",
    a: "No. All grading runs locally in your browser with WebGL. Your photos never leave your device.",
  },
  {
    q: "Which Fujifilm film simulations are included?",
    a: "All fourteen: Provia, Velvia, Astia, Classic Chrome, Reala Ace, Pro Neg. Hi, Pro Neg. Std, Classic Neg., Nostalgic Neg., Acros, Monochrome, Sepia, Eterna and Eterna Bleach Bypass.",
  },
  {
    q: "What is a film simulation recipe?",
    a: "A recipe is a film simulation plus in-camera style adjustments: grain, color, highlight and shadow tone, white balance shift and Color Chrome FX Blue. FUJIDITS encodes the recipe in the page URL, so copying the link shares the exact look.",
  },
  {
    q: "Which files can I edit?",
    a: "JPEG, PNG, WebP, GIF and AVIF photos up to 4096 px on the long edge. Save as JPEG or PNG at the original size or resized.",
  },
];

export function About() {
  return (
    <div className="about">
      <section className="about-section">
        <p className="mono about-kicker">About the darkroom</p>
        <h2 className="about-title">Fujifilm color, without the camera menu.</h2>
        <p className="about-copy">
          FUJIDITS is a free online photo editor built around Fujifilm&rsquo;s film simulations -
          the same looks X-series and GFX cameras bake into their JPEGs. Drop in a photo, pick a
          film, tune the recipe the way you would in the Q menu, and export. Every grade is rendered
          on your own device with WebGL, so your photos are never uploaded, queued or stored.
        </p>
      </section>

      <section className="about-section">
        <p className="mono about-kicker">The film stock</p>
        <h2 className="about-title">Fourteen simulations, one dial.</h2>
        <ul className="glossary">
          {FILM_SIMS.map((s) => (
            <li key={s.id} className="glossary-item">
              <span className="glossary-idx mono">{s.index}</span>
              <div>
                <h3 className="glossary-name">{s.name}</h3>
                <p className="glossary-desc">{s.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="about-section">
        <p className="mono about-kicker">Questions</p>
        <h2 className="about-title">Asked around the darkroom.</h2>
        <dl className="faq">
          {FAQ.map((f) => (
            <div key={f.q} className="faq-item">
              <dt className="faq-q">{f.q}</dt>
              <dd className="faq-a">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <footer className="footer">
        <p className="mono">
          FUJIDITS · A free darkroom for Fuji color
        </p>
        <p className="mono footer-fine">
          Not affiliated with or endorsed by FUJIFILM Corporation. Film simulation names are
          trademarks of FUJIFILM and are used descriptively.
        </p>
      </footer>
    </div>
  );
}
