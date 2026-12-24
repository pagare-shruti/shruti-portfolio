function TechnicalVisual() {
  return (
    <div className="technical-visual" aria-hidden="true">
      <div className="technical-visual__label">
        <span>FIELD NOTES</span>
        <span>01 — 03</span>
      </div>
      <svg
        className="technical-visual__diagram"
        viewBox="0 0 480 380"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path className="technical-visual__grid" d="M40 40H440M40 120H440M40 200H440M40 280H440M40 360H440M40 40V360M120 40V360M200 40V360M280 40V360M360 40V360M440 40V360" />
        <path className="technical-visual__axis" d="M40 320H440M80 40V360" />
        <path className="technical-visual__trace" d="M80 268L145 230L205 249L270 158L330 180L400 94" />
        <circle className="technical-visual__point" cx="145" cy="230" r="5" />
        <circle className="technical-visual__point" cx="270" cy="158" r="5" />
        <circle className="technical-visual__point technical-visual__point--large" cx="400" cy="94" r="8" />
        <path className="technical-visual__tick" d="M400 64V40M376 94H350" />
      </svg>
      <div className="technical-visual__caption">
        <span>DATA / SYSTEMS / IDEAS</span>
        <span>FIG. 01</span>
      </div>
    </div>
  );
}

export default TechnicalVisual;
