// ===== Year =====
document.getElementById("year").textContent = new Date().getFullYear();

// ===== Navbar scroll state =====
const navbar = document.getElementById("navbar");
const backToTop = document.getElementById("backToTop");

function onScroll() {
  const scrolled = window.scrollY > 40;
  navbar.classList.toggle("scrolled", scrolled);
  backToTop.classList.toggle("visible", window.scrollY > 500);
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// ===== Mobile nav toggle =====
const navToggle = document.getElementById("navToggle");
navToggle.addEventListener("click", () => {
  document.body.classList.toggle("nav-open");
});
document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", () => document.body.classList.remove("nav-open"));
});

// ===== Active nav link on scroll =====
const sections = document.querySelectorAll("section[id]");
const navLinks = document.querySelectorAll(".nav-link");

const navObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute("id");
        navLinks.forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
        });
      }
    });
  },
  { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
);
sections.forEach((section) => navObserver.observe(section));

// ===== Reveal on scroll (elements already in view at load stay visible) =====
const revealEls = document.querySelectorAll(".reveal");
const revealObserver = new IntersectionObserver(
  (entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        entry.target.classList.remove("pre-reveal");
        obs.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);
revealEls.forEach((el) => {
  const rect = el.getBoundingClientRect();
  const alreadyVisible = rect.top < window.innerHeight * 0.95;
  if (!alreadyVisible) el.classList.add("pre-reveal");
  revealObserver.observe(el);
});

// ===== Animated stat counters =====
const statNums = document.querySelectorAll(".stat-num");
const statsObserver = new IntersectionObserver(
  (entries, obs) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = parseInt(el.dataset.count, 10);
      let current = 0;
      const step = Math.max(1, Math.ceil(target / 30));
      const tick = () => {
        current = Math.min(current + step, target);
        el.textContent = current;
        if (current < target) requestAnimationFrame(tick);
      };
      tick();
      obs.unobserve(el);
    });
  },
  { threshold: 0.5 }
);
statNums.forEach((el) => statsObserver.observe(el));

// ===== Contact form (mailto fallback) =====
const contactForm = document.getElementById("contactForm");
if (contactForm) {
  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = new FormData(contactForm);
    const name = data.get("name");
    const email = data.get("email");
    const message = data.get("message");
    const subject = encodeURIComponent(`Portfolio inquiry from ${name}`);
    const body = encodeURIComponent(`${message}\n\n— ${name} (${email})`);
    window.location.href = `mailto:chukwudinwafor34@gmail.com?subject=${subject}&body=${body}`;
  });
}
