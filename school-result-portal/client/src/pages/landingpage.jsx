
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { appConfig } from '../config/appConfig';
import './Landing.css';
import PublicResultChecker from '../components/PublicResultChecker';
const school = {
  name: appConfig.schoolName || 'Your School Name',
  short: appConfig.shortName || 'YSN',
  motto: appConfig.motto || 'Knowledge, Character, Service',
  phone: appConfig.phone || '+234 800 000 0000',
  email: appConfig.email || 'info@school.edu.ng',
  address: appConfig.address || '1 School Road, Ikeja, Lagos, Nigeria',
  logo: appConfig.logoUrl || '',
};

const navLinks = [
  ['About', '#about'],
  ['Programmes', '#programmes'],
  ['School life', '#life'],
  ['Admissions', '#admissions'],
  ['Contact', '#contact'],
];

const programmes = [
  {
    title: 'Nursery',
    level: 'Ages 3–5',
    description:
      'A caring introduction to learning through play, language development, creativity and early numeracy.',
  },
  {
    title: 'Primary',
    level: 'Primary 1–6',
    description:
      'A strong foundation in literacy, numeracy, practical learning and the values children need to grow.',
  },
  {
    title: 'Junior Secondary',
    level: 'JSS 1–3',
    description:
      'A balanced curriculum that develops independent thinking, confidence and essential academic skills.',
  },
  {
    title: 'Senior Secondary',
    level: 'SS 1–3',
    description:
      'Focused academic pathways and preparation for WAEC, NECO, JAMB and future opportunities.',
  },
];

const schoolLife = [
  {
    title: 'Learning together',
    description: 'A supportive classroom environment where students are encouraged to participate.',
    image:
      'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=900&q=85',
    alt: 'Students learning together in a classroom',
  },
  {
    title: 'Sports and recreation',
    description: 'Opportunities to stay active, develop teamwork and enjoy healthy competition.',
    image:
      'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=900&q=85',
    alt: 'Students taking part in outdoor sports',
  },
  {
    title: 'Science and discovery',
    description: 'Practical learning that encourages curiosity, observation and problem-solving.',
    image:
      'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=900&q=85',
    alt: 'Science laboratory equipment',
  },
];

const admissionSteps = [
  {
    number: '01',
    title: 'Make an enquiry',
    description: 'Contact the school office or send an online enquiry to express your interest.',
  },
  {
    number: '02',
    title: 'Complete an assessment',
    description: 'Arrange an age-appropriate entrance assessment where applicable.',
  },
  {
    number: '03',
    title: 'Receive admission guidance',
    description: 'The school will communicate the outcome and explain the next steps.',
  },
  {
    number: '04',
    title: 'Complete registration',
    description: 'Submit the required documents and complete the registration process.',
  },
];

const Icon = ({ name, size = 22 }) => {
  const paths = {
    book: (
      <>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z" />
        <path d="M4 5.5v14A2.5 2.5 0 0 1 6.5 17H20" />
      </>
    ),
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="10" cy="7" r="4" />
        <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    shield: (
      <>
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    monitor: (
      <>
        <rect x="3" y="4" width="18" height="13" rx="2" />
        <path d="M8 21h8M12 17v4" />
      </>
    ),
    arrow: (
      <>
        <path d="M5 12h14" />
        <path d="m12 5 7 7-7 7" />
      </>
    ),
    pin: (
      <>
        <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    phone: (
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 10a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2z" />
    ),
    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </>
    ),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
};

const Landing = () => {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  const submitEnquiry = (event) => {
    event.preventDefault();

    const form = event.currentTarget;
    const name = form.elements.name.value;
    const message = form.elements.message.value;

    const subject = encodeURIComponent('Website enquiry');
    const body = encodeURIComponent(
      `Name: ${name}\n\nMessage:\n${message}`
    );

    window.location.href = `mailto:${school.email}?subject=${subject}&body=${body}`;
  };

  return (
    <div className="school-site">
      <a className="site-skip-link" href="#main-content">
        Skip to content
      </a>

      {/* Navigation */}
      <header className="site-header">
        <div className="site-container header-inner">
          <a href="#top" className="school-brand" onClick={closeMenu}>
            {school.logo ? (
              <img src={school.logo} alt={`${school.name} logo`} />
            ) : (
              <span className="brand-placeholder">
                {school.short.slice(0, 2)}
              </span>
            )}

            <span className="brand-name">{school.name}</span>
          </a>

          <button
            type="button"
            className={`mobile-menu-button ${menuOpen ? 'active' : ''}`}
            onClick={() => setMenuOpen((current) => !current)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
          >
            <span />
            <span />
            <span />
          </button>

          <nav className={`site-navigation ${menuOpen ? 'menu-open' : ''}`}>
            {navLinks.map(([label, href]) => (
              <a key={href} href={href} onClick={closeMenu}>
                {label}
              </a>
            ))}

            <Link
              to="/login"
              className="nav-login"
              onClick={closeMenu}
            >
              Portal login
            </Link>
          </nav>
        </div>
      </header>

      <main id="main-content">
        {/* Hero */}
        <section className="hero-section" id="top">
          <div className="site-container hero-layout">
            <div className="hero-content">
              <span className="section-eyebrow">
                Welcome to {school.short}
              </span>

              <h1>
                A strong foundation for a
                <span> brighter future.</span>
              </h1>

              <p className="hero-description">
                {school.name} is committed to providing a supportive
                learning environment where every child can develop
                knowledge, confidence and good character.
              </p>

              <div className="hero-actions">
                <a href="#admissions" className="button button-primary">
                  Enquire about admission
                  <Icon name="arrow" size={18} />
                </a>

                <Link to="/login" className="button button-outline">
                  Access school portal
                </Link>
              </div>

              <div className="hero-motto">
                <span className="motto-line" />
                <span>{school.motto}</span>
              </div>
            </div>

            <div className="hero-image-wrap">
              <img
                className="hero-image"
                src="https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1400&q=90"
                alt="School children learning together in a classroom"
                fetchPriority="high"
              />
              <div className="hero-image-caption">
                <span className="caption-mark" />
                <span>Learning, growth and opportunity</span>
              </div>
            </div>
          </div>
        </section>

        {/* About */}
        <section className="content-section about-section" id="about">
          <div className="site-container about-layout">
            <div className="section-heading">
              <span className="section-eyebrow">Who we are</span>
              <h2>Education built on knowledge and character.</h2>
            </div>

            <div className="about-copy">
              <p>
                At {school.name}, we believe that education should
                prepare children not only for examinations, but also
                for the opportunities and responsibilities of life.
              </p>

              <p>
                We aim to provide a positive environment where students
                are encouraged to ask questions, develop their abilities
                and treat others with respect.
              </p>

              <a href="#programmes" className="text-link">
                Explore our programmes <Icon name="arrow" size={17} />
              </a>
            </div>
          </div>

          <div className="site-container values-row">
            <article className="value-item">
              <span className="value-icon"><Icon name="book" /></span>
              <div>
                <h3>Academic development</h3>
                <p>Building strong foundations through structured learning.</p>
              </div>
            </article>

            <article className="value-item">
              <span className="value-icon"><Icon name="users" /></span>
              <div>
                <h3>Personal growth</h3>
                <p>Encouraging confidence, responsibility and cooperation.</p>
              </div>
            </article>

            <article className="value-item">
              <span className="value-icon"><Icon name="shield" /></span>
              <div>
                <h3>Good character</h3>
                <p>Promoting respect, discipline and integrity.</p>
              </div>
            </article>
          </div>
        </section>

        {/* Programmes */}
        <section className="content-section programmes-section" id="programmes">
          <div className="site-container">
            <div className="section-heading centered-heading">
              <span className="section-eyebrow">Academic programmes</span>
              <h2>Learning at every stage.</h2>
              <p>
                A continuous educational journey designed to support
                children as they grow and progress.
              </p>
            </div>

            <div className="programme-grid">
              {programmes.map((programme, index) => (
                <article className="programme-card" key={programme.title}>
                  <span className="programme-number">
                    0{index + 1}
                  </span>

                  <p className="programme-level">{programme.level}</p>
                  <h3>{programme.title}</h3>
                  <p className="programme-description">
                    {programme.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* School life */}
        <section className="content-section life-section" id="life">
          <div className="site-container">
            <div className="section-heading life-heading">
              <div>
                <span className="section-eyebrow">Beyond the classroom</span>
                <h2>Everyday opportunities to grow.</h2>
              </div>

              <p>
                A well-rounded school experience includes learning,
                participation, creativity and time to develop new skills.
              </p>
            </div>

            <div className="life-grid">
              {schoolLife.map((item) => (
                <article className="life-card" key={item.title}>
                  <div className="life-image-wrap">
                    <img
                      src={item.image}
                      alt={item.alt}
                      loading="lazy"
                    />
                  </div>

                  <div className="life-card-content">
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* School portal */}
        <section className="portal-section">
          <div className="site-container portal-layout">
            <div className="portal-icon">
              <Icon name="monitor" size={30} />
            </div>

            <div className="portal-copy">
              <span className="section-eyebrow">School result portal</span>
              <h2>Stay connected to your child's progress.</h2>
              <p>
                Parents and students can access published academic
                results online. Teachers and administrators can use
                the portal to support school result management.
              </p>
            </div>

            <div className="portal-actions">
  <PublicResultChecker />

  <Link to="/login" className="button button-light">
    Sign in to portal <Icon name="arrow" size={18} />
  </Link>
</div>
          </div>
        </section>

        {/* Admissions */}
        <section className="content-section admissions-section" id="admissions">
          <div className="site-container">
            <div className="section-heading centered-heading">
              <span className="section-eyebrow">Admissions</span>
              <h2>Taking the next step.</h2>
              <p>
                Get in touch with the school to learn about available
                places, admission requirements and the application process.
              </p>
            </div>

            <div className="admission-steps">
              {admissionSteps.map((step) => (
                <article className="admission-step" key={step.number}>
                  <span className="step-number">{step.number}</span>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </article>
              ))}
            </div>

            <div className="admission-action">
              <a
                className="button button-primary"
                href={`mailto:${school.email}?subject=${encodeURIComponent('Admission enquiry')}`}
              >
                Make an admission enquiry
                <Icon name="arrow" size={18} />
              </a>
            </div>
          </div>
        </section>

        {/* Contact */}
        <section className="content-section contact-section" id="contact">
          <div className="site-container contact-layout">
            <div className="contact-information">
              <span className="section-eyebrow">Get in touch</span>
              <h2>We would be glad to hear from you.</h2>
              <p>
                Contact the school for enquiries about admissions,
                academic programmes or general information.
              </p>

              <div className="contact-detail">
                <span><Icon name="pin" /></span>
                <div>
                  <strong>School address</strong>
                  <p>{school.address}</p>
                </div>
              </div>

              <div className="contact-detail">
                <span><Icon name="phone" /></span>
                <div>
                  <strong>Telephone</strong>
                  <a href={`tel:${school.phone.replace(/[^\d+]/g, '')}`}>
                    {school.phone}
                  </a>
                </div>
              </div>

              <div className="contact-detail">
                <span><Icon name="mail" /></span>
                <div>
                  <strong>Email</strong>
                  <a href={`mailto:${school.email}`}>{school.email}</a>
                </div>
              </div>
            </div>

            <form className="contact-form" onSubmit={submitEnquiry}>
              <h3>Send an enquiry</h3>
              <p>Complete the form and your email application will open.</p>

              <label htmlFor="enquiry-name">Your name</label>
              <input
                id="enquiry-name"
                name="name"
                type="text"
                placeholder="Enter your name"
                autoComplete="name"
                required
              />

              <label htmlFor="enquiry-message">How can we help?</label>
              <textarea
                id="enquiry-message"
                name="message"
                rows="5"
                placeholder="Write your message..."
                required
              />

              <button type="submit" className="button button-primary">
                Send enquiry <Icon name="arrow" size={18} />
              </button>
            </form>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="site-footer">
        <div className="site-container footer-main">
          <div className="footer-brand">
            <div className="footer-school-name">{school.name}</div>
            <p>{school.motto}</p>
          </div>

          <div className="footer-links">
            <a href="#about">About</a>
            <a href="#programmes">Programmes</a>
            <a href="#admissions">Admissions</a>
            <a href="#contact">Contact</a>
            <Link to="/login">Portal login</Link>
          </div>
        </div>

        <div className="site-container footer-bottom">
          <p>
            © {new Date().getFullYear()} {school.name}. All rights reserved.
          </p>
          <Link to="/forgot-password">Forgot password?</Link>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
