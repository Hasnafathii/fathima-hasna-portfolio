/* =========================================================
   FATHIMA HASNA — PORTFOLIO SCRIPT
   ---------------------------------------------------------
   Plain JavaScript, no libraries. One small function per
   feature, all started at the bottom of this file.

   01. Helpers
   02. Sticky header state
   03. Mobile menu
   04. Active navigation link
   05. Scroll reveal animations
   06. Contact form (validation + backend request)
   07. Back to top
   08. Footer year
   09. Start everything
   ========================================================= */

"use strict";

/* =========================================================
   01. HELPERS
   ========================================================= */

const $  = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => Array.from(parent.querySelectorAll(selector));

/** True when the visitor has asked their device to reduce motion. */
const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Runs `callback` at most once per animation frame.
 * Keeps scroll handlers light and smooth.
 */
function throttleFrame(callback) {
  let queued = false;
  return (...args) => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      callback(...args);
      queued = false;
    });
  };
}

/* =========================================================
   02. STICKY HEADER STATE
   Adds a subtle background once the page is scrolled.
   ========================================================= */

function initStickyHeader() {
  const header = $("#siteHeader");
  if (!header) return;

  const update = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  };

  window.addEventListener("scroll", throttleFrame(update), { passive: true });
  update();
}

/* =========================================================
   03. MOBILE MENU
   ========================================================= */

function initMobileMenu() {
  const button = $("#menuBtn");
  const menu = $("#navLinks");
  if (!button || !menu) return;

  const closeMenu = () => {
    menu.classList.remove("is-open");
    button.classList.remove("is-open");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", "Open menu");
  };

  button.addEventListener("click", () => {
    const isOpen = menu.classList.toggle("is-open");
    button.classList.toggle("is-open", isOpen);
    button.setAttribute("aria-expanded", String(isOpen));
    button.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  });

  // Close the menu after choosing a link.
  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });

  // Close with Escape.
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

  // Close when the window grows back to desktop size.
  window.addEventListener("resize", () => {
    if (window.innerWidth > 1080) closeMenu();
  });
}

/* =========================================================
   04. ACTIVE NAVIGATION LINK
   Highlights the link of the section currently on screen.
   ========================================================= */

function initActiveNav() {
  const links = $$(".nav-link");
  if (!links.length) return;

  const sections = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  if (!sections.length) return;

  const setActive = (id) => {
    links.forEach((link) => {
      const isActive = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  const update = () => {
    const marker = window.innerHeight * 0.32;
    let current = sections[0];

    for (const section of sections) {
      if (section.getBoundingClientRect().top <= marker) current = section;
    }

    // At the very bottom, force the last section (Contact) active.
    const atBottom =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 4;

    if (atBottom) current = sections[sections.length - 1];

    setActive(current.id);
  };

  window.addEventListener("scroll", throttleFrame(update), { passive: true });
  update();
}

/* =========================================================
   05. SCROLL REVEAL
   Elements with [data-reveal] fade up when first seen.
   The animation itself lives in style.css.
   ========================================================= */

function initScrollReveal() {
  const elements = $$("[data-reveal]");
  if (!elements.length) return;

  // Very old browser? Show everything immediately.
  if (!("IntersectionObserver" in window) || prefersReducedMotion()) {
    elements.forEach((el) => el.classList.add("is-revealed"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-revealed");
        observer.unobserve(entry.target); // animate once
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );

  elements.forEach((el) => observer.observe(el));
}

/* =========================================================
   06. CONTACT FORM
   Checks the fields in the browser, then sends the message
   to the backend at POST /api/contact (see server.js).
   ========================================================= */

function initContactForm() {
  const form = $("#contactForm");
  const status = $("#formStatus");
  if (!form || !status) return;

  const submitBtn = $("#submitBtn");
  const label = submitBtn ? $(".btn-label", submitBtn) : null;
  const honeypot = $("#website");

  const fields = {
    name: {
      input: $("#name"),
      error: $("#nameError"),
      validate: (value) =>
        value.trim().length >= 2 ? "" : "Please enter at least 2 characters.",
    },
    email: {
      input: $("#email"),
      error: $("#emailError"),
      validate: (value) => {
        const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        if (!value.trim()) return "Please enter your email address.";
        return pattern.test(value.trim())
          ? ""
          : "That email doesn't look right. Try name@example.com.";
      },
    },
    subject: {
      input: $("#subject"),
      error: $("#subjectError"),
      validate: (value) =>
        value.trim().length >= 3 ? "" : "Please add a short subject.",
    },
    message: {
      input: $("#message"),
      error: $("#messageError"),
      validate: (value) =>
        value.trim().length >= 10 ? "" : "Please write at least 10 characters.",
    },
  };

  /** Checks one field, writes its error message. Returns true when valid. */
  function validateField(key) {
    const field = fields[key];
    if (!field || !field.input) return true;

    const message = field.validate(field.input.value);
    const wrapper = field.input.closest(".field");

    if (field.error) field.error.textContent = message;
    if (wrapper) wrapper.classList.toggle("invalid", Boolean(message));

    return message === "";
  }

  /** Shows an error sent back by the server under the right field. */
  function setFieldError(key, message) {
    const field = fields[key];
    if (!field || !field.input) return;

    if (field.error) field.error.textContent = message;
    const wrapper = field.input.closest(".field");
    if (wrapper) wrapper.classList.add("invalid");
  }

  // Validate a field when the visitor leaves it; clear errors as they type.
  Object.entries(fields).forEach(([key, field]) => {
    if (!field.input) return;

    field.input.addEventListener("blur", () => validateField(key));

    field.input.addEventListener("input", () => {
      const wrapper = field.input.closest(".field");
      if (wrapper && wrapper.classList.contains("invalid")) validateField(key);
      if (status.textContent) {
        status.textContent = "";
        status.classList.remove("error");
      }
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.textContent = "";
    status.classList.remove("error");

    const allValid = Object.keys(fields).map(validateField).every(Boolean);

    if (!allValid) {
      status.textContent = "Please fix the highlighted fields and try again.";
      status.classList.add("error");

      const firstInvalid = $(".field.invalid input, .field.invalid textarea", form);
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const originalLabel = label ? label.textContent : "Send Message";
    const payload = {
      name: fields.name.input.value.trim(),
      email: fields.email.input.value.trim(),
      subject: fields.subject.input.value.trim(),
      message: fields.message.input.value.trim(),
      website: honeypot ? honeypot.value : "",
    };

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.classList.add("loading");
    }
    if (label) label.textContent = "Sending…";
    form.setAttribute("aria-busy", "true");

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 45000);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (data.errors) {
          Object.entries(data.errors).forEach(([key, message]) =>
            setFieldError(key, message)
          );
        }

        const firstServerInvalid = $(
          ".field.invalid input, .field.invalid textarea",
          form
        );
        if (firstServerInvalid) firstServerInvalid.focus();

        throw new Error(
          data.message || "The message could not be sent. Please try again."
        );
      }

      // Success — clear the form and show the server's friendly message.
      form.reset();
      $$(".field", form).forEach((el) => el.classList.remove("invalid"));
      $$(".error-msg", form).forEach((el) => (el.textContent = ""));

      status.classList.remove("error");
      status.textContent =
        data.message || "Thank you! Your message has been sent.";
    } catch (error) {
      status.classList.add("error");

      if (error.name === "AbortError") {
        status.textContent =
          "The request took too long. Please try again or email me at hasnafathii2398@gmail.com.";
      } else if (
        error.message === "Failed to fetch" ||
        error.message === "NetworkError when attempting to fetch resource."
      ) {
        status.textContent =
          "Sorry, the message could not be sent. Please email me at hasnafathii2398@gmail.com.";
      } else {
        status.textContent = error.message;
      }
    } finally {
      window.clearTimeout(timeout);
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.classList.remove("loading");
      }
      if (label) label.textContent = originalLabel;
      form.removeAttribute("aria-busy");
    }
  });
}

/* =========================================================
   07. BACK TO TOP
   ========================================================= */

function initBackToTop() {
  const button = $("#toTop");
  if (!button) return;

  const updateVisibility = () => {
    button.classList.toggle("is-visible", window.scrollY > 480);
  };

  window.addEventListener("scroll", throttleFrame(updateVisibility), {
    passive: true,
  });

  button.addEventListener("click", () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  });

  updateVisibility();
}

/* =========================================================
   08. FOOTER YEAR
   ========================================================= */

function initFooterYear() {
  const year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());
}

/* =========================================================
   09. START EVERYTHING
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  initStickyHeader();
  initMobileMenu();
  initActiveNav();
  initScrollReveal();
  initContactForm();
  initBackToTop();
  initFooterYear();
});
