function Timeline({ items, label }) {
  return (
    <ol className="journey-timeline" aria-label={label}>
      {items.map(({ title, detail, status, statusType }, index) => (
        <li className="journey-timeline__item" key={title}>
          <span className="journey-timeline__marker" aria-hidden="true">
            {String(index + 1).padStart(2, "0")}
          </span>
          <div className="journey-timeline__content">
            <div className="journey-timeline__heading">
              <h3>{title}</h3>
              <span className={`journey-timeline__status journey-timeline__status--${statusType}`}>
                {status}
              </span>
            </div>
            {detail && <p>{detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export default Timeline;
