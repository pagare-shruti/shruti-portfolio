import { motion, useReducedMotion } from "framer-motion";
import FocusAreaCard from "../components/FocusAreaCard.jsx";
import Footer from "../components/Footer.jsx";
import Navbar from "../components/Navbar.jsx";
import SectionHeading from "../components/SectionHeading.jsx";
import Timeline from "../components/Timeline.jsx";
import {
  currentFocus,
  educationItems,
  journeyItems,
  personalDevelopmentCopy,
} from "../data/aboutData.js";

function About() {
  const reduceMotion = useReducedMotion();
  const reveal = (delay = 0) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 16 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.15 },
    transition: { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] },
  });

  return (
    <>
      <Navbar />
      <main className="about-page" id="top">
        <section className="about-hero container" aria-labelledby="about-page-title">
          <motion.div {...reveal()}>
            <p className="eyebrow">
              <span className="eyebrow__line" />
              About / 01
            </p>
            <h1 id="about-page-title">Shruti Pagare</h1>
            <p className="about-hero__role">AI &amp; Data Analytics Developer</p>
            <p className="about-hero__intro">
              I have a Computer Engineering background and an interest in Data
              Analytics, Artificial Intelligence, Machine Learning, and
              software and application development. I enjoy learning through
              practical projects and exploring how technology can help solve
              real-world problems.
            </p>
          </motion.div>
        </section>

        <section className="about-section section" id="education" aria-labelledby="education-title">
          <div className="container">
            <motion.div {...reveal()}>
              <SectionHeading
                eyebrow="01 / Education"
                title="Learning through engineering."
                description="My education in Computer Engineering."
                id="education-title"
              />
            </motion.div>
            <motion.div {...reveal(0.06)}>
              <Timeline items={educationItems} label="Education timeline" />
            </motion.div>
          </div>
        </section>

        <section className="about-section about-section--alternate section" id="journey" aria-labelledby="journey-title">
          <div className="container">
            <motion.div {...reveal()}>
              <SectionHeading
                eyebrow="02 / Professional journey"
                title="A journey of learning and making."
                description="Projects are marked separately from areas that are still in progress."
                id="journey-title"
              />
            </motion.div>
            <motion.div {...reveal(0.06)}>
              <Timeline items={journeyItems} label="Professional learning journey" />
            </motion.div>
            <div className="journey-legend" aria-label="Timeline status guide">
              <span><i className="journey-legend__mark journey-legend__mark--completed" />Completed project</span>
              <span><i className="journey-legend__mark journey-legend__mark--ongoing" />Ongoing learning</span>
            </div>
          </div>
        </section>

        <section className="about-section section" id="current-focus" aria-labelledby="current-focus-title">
          <div className="container">
            <motion.div {...reveal()}>
              <SectionHeading
                eyebrow="03 / Current focus"
                title="Areas I’m exploring."
                id="current-focus-title"
              />
            </motion.div>
            <div className="about-focus-grid">
              {currentFocus.map((item, index) => (
                <motion.div key={item.icon} {...reveal(index * 0.07)}>
                  <FocusAreaCard {...item} />
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section className="personal-development section" id="personal-development" aria-labelledby="personal-development-title">
          <div className="container personal-development__inner">
            <motion.div {...reveal()}>
              <p className="eyebrow">04 / Personal development</p>
              <h2 id="personal-development-title">Progress, built one step at a time.</h2>
              <p>{personalDevelopmentCopy}</p>
            </motion.div>
            <span className="personal-development__index" aria-hidden="true">04</span>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

export default About;
