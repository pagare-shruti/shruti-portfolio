import { BrainCircuit, ChartNoAxesCombined, Code2 } from "lucide-react";

const icons = {
  analytics: ChartNoAxesCombined,
  ai: BrainCircuit,
  development: Code2,
};

function FocusAreaCard({ title, description, icon }) {
  const Icon = icons[icon];

  return (
    <article className="about-focus-card">
      <Icon aria-hidden="true" size={20} strokeWidth={1.5} />
      <h3>{title}</h3>
      <p>{description}</p>
    </article>
  );
}

export default FocusAreaCard;
