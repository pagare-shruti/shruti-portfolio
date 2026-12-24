import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowUpRight, BrainCircuit, ChartNoAxesCombined, Code2 } from "lucide-react";
import Button from "../components/Button.jsx";
import Footer from "../components/Footer.jsx";
import Navbar from "../components/Navbar.jsx";
import ProjectCard from "../components/ProjectCard.jsx";
import SectionHeading from "../components/SectionHeading.jsx";
import TechnicalVisual from "../components/TechnicalVisual.jsx";

const highlights = [
  {
    number: "01",
    title: "Data Analytics",
    description: "Exploring insights through data.",
    icon: ChartNoAxesCombined,
  },
  {
    number: "02",
    title: "Artificial Intelligence & Machine Learning",
    description: "Interested in intelligent systems and machine learning.",
    icon: BrainCircuit,
  },
  {
    number: "03",
    title: "Software Development",
    description: "Building practical projects with modern tools.",
    icon: Code2,
  },
];

const projects = [
  {
    number: "01",
    title: "Superstore Sales Analysis",
    technology: "Microsoft Excel",
    description: "An Excel project exploring Superstore sales data.",
  },
  {
    number: "02",
    title: "Parking Lot Management Database",
    technology: "MySQL",
    description: "A database project for parking lot management.",
  },
];

function Home() {
  const reduceMotion = useReducedMotion();
  const reveal = (delay = 0) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 18 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.2 },
    transition: { duration: 0.58, delay, ease: [0.22, 1, 0.36, 1] },
  });

  return (
    <>
      <Navbar />
      <main id="top">
        <section className="hero container" aria-labelledby="hero-title">
          <motion.div className="hero__content" {...reveal()}>
            <p className="eyebrow hero__eyebrow">
              <span className="eyebrow__line" />
              AI · Data · Engineering
            </p>
            <h1 id="hero-title">
              Shruti <span className="text-muted">Pagare</span>
            </h1>
            <p className="hero__role">AI &amp; Data Analytics Developer</p>
            <p className="hero__intro">
              I am a Computer Engineering student interested in Data Analytics,
              Artificial Intelligence, Machine Learning and Software
              Development. I enjoy exploring technology and building practical
              projects using modern development tools.
            </p>
            <div className="hero__actions">
              <Button href="#projects">Explore My Work</Button>
              <Button href="#contact" variant="secondary">
                Get In Touch
              </Button>
            </div>
          </motion.div>
          <motion.div className="hero__visual" {...reveal(0.12)}>
            <TechnicalVisual />
          </motion.div>
          <a className="hero__scroll" href="#highlights">
            <span>Scroll to discover</span>
            <ArrowDown aria-hidden="true" size={15} />
          </a>
          <span className="hero__coordinates" aria-hidden="true">01 / INTRODUCTION</span>
        </section>

        <section className="focus section" id="highlights" aria-labelledby="highlights-title">
          <div className="container">
            <motion.div {...reveal()}>
              <SectionHeading
                eyebrow="01 / Professional highlights"
                title="Areas I’m curious about"
                description="The fields that shape my interests as a Computer Engineering student."
                id="highlights-title"
              />
            </motion.div>
            <div className="focus-grid">
              {highlights.map(({ number, title, description, icon: Icon }, index) => (
                <motion.article
                  className="focus-card"
                  key={number}
                  {...reveal(index * 0.07)}
                >
                  <div className="focus-card__top">
                    <span>{number}</span>
                    <Icon aria-hidden="true" size={19} strokeWidth={1.5} />
                  </div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </motion.article>
              ))}
            </div>
          </div>
        </section>

        <section className="work section container" id="projects" aria-labelledby="projects-title">
          <motion.div {...reveal()}>
            <SectionHeading
              eyebrow="02 / Featured projects"
              title="Selected work"
              description="A couple of projects from my learning journey."
              id="projects-title"
            />
          </motion.div>
          <div className="project-grid">
            {projects.map((project, index) => (
              <motion.div key={project.number} {...reveal(index * 0.08)}>
                <ProjectCard {...project} />
              </motion.div>
            ))}
          </div>
        </section>

        <section className="about-preview section" id="about" aria-labelledby="about-title">
          <div className="container about-preview__inner">
            <motion.div className="about-preview__content" {...reveal()}>
              <p className="eyebrow">03 / A little about me</p>
              <h2 id="about-title">
                Learning by exploring. <span className="text-muted">Building by doing.</span>
              </h2>
              <p>
                I’m Shruti Pagare, a Computer Engineering student interested
                in how data, AI and software can come together in practical
                projects. I enjoy learning new tools and putting ideas into
                practice.
              </p>
              <Button href="#highlights" variant="secondary">
                More About Me
              </Button>
            </motion.div>
            <motion.div className="about-preview__index" {...reveal(0.1)} aria-hidden="true">
              <span>SP</span>
              <span>COMPUTER ENGINEERING</span>
            </motion.div>
          </div>
        </section>

        <section className="contact section" id="contact" aria-labelledby="contact-title">
          <div className="container contact__inner">
            <motion.div {...reveal()}>
              <p className="eyebrow">04 / Contact</p>
              <h2 id="contact-title">
                Have a project in mind? <span className="text-muted">Let’s connect.</span>
              </h2>
              <p className="contact__copy">
                I’m always glad to connect with people who share an interest
                in technology and building useful things.
              </p>
              <Button href="#footer" variant="secondary">
                Get In Touch
              </Button>
            </motion.div>
            <ArrowUpRight className="contact__mark" aria-hidden="true" strokeWidth={1} />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

export default Home;
