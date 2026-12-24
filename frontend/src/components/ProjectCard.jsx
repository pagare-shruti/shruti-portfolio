import { ArrowUpRight } from "lucide-react";

function ProjectCard({ number, title, technology, description }) {
  return (
    <article className="project-card">
      <div className="project-card__top">
        <span className="project-card__number">{number}</span>
        <span className="project-card__technology">{technology}</span>
      </div>
      <div className="project-card__body">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      <a
        className="project-card__link"
        href="#contact"
        aria-label={`Ask about ${title}`}
      >
        View Project
        <ArrowUpRight aria-hidden="true" size={16} />
      </a>
    </article>
  );
}

export default ProjectCard;
