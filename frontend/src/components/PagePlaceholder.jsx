import SectionHeading from "./SectionHeading.jsx";

function PagePlaceholder({ title }) {
  return (
    <main className="placeholder-page container">
      <SectionHeading eyebrow="Portfolio" title={title} />
      <p className="placeholder-page__note">
        This section is reserved for your details and will be developed in a
        later step.
      </p>
    </main>
  );
}

export default PagePlaceholder;
