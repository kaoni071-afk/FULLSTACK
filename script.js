
/* =====================================
   KAO NY - PERSONAL PORTFOLIO
   JavaScript
===================================== */


/* 1. MOBILE NAVIGATION */

const menuBtn = document.getElementById("menuBtn");
const navbar = document.getElementById("navbar");

if (menuBtn && navbar) {
    const menuIcon = menuBtn.querySelector("i");

    menuBtn.addEventListener("click", () => {
        const isOpen = navbar.classList.toggle("show");

        menuBtn.setAttribute("aria-expanded", String(isOpen));

        if (menuIcon) {
            menuIcon.className = isOpen
                ? "fas fa-xmark"
                : "fas fa-bars";
        }
    });

    document.querySelectorAll(".navbar a").forEach(link => {
        link.addEventListener("click", () => {
            navbar.classList.remove("show");
            menuBtn.setAttribute("aria-expanded", "false");

            if (menuIcon) {
                menuIcon.className = "fas fa-bars";
            }
        });
    });
}


/* 2. DARK MODE / LIGHT MODE */

const themeBtn = document.getElementById("themeBtn");

if (themeBtn) {
    const themeIcon = themeBtn.querySelector("i");
    const savedTheme = localStorage.getItem("portfolio-theme");

    if (savedTheme === "light") {
        document.body.classList.add("light-mode");
    }

    function updateThemeIcon() {
        if (!themeIcon) return;

        const isLight = document.body.classList.contains("light-mode");

        themeIcon.className = isLight
            ? "fas fa-sun"
            : "fas fa-moon";
    }

    updateThemeIcon();

    themeBtn.addEventListener("click", () => {
        document.body.classList.toggle("light-mode");

        const isLight =
            document.body.classList.contains("light-mode");

        localStorage.setItem(
            "portfolio-theme",
            isLight ? "light" : "dark"
        );

        updateThemeIcon();
    });
}


/* 3. TYPING ANIMATION */

const words = [
    "Computer Science Student",
    "Web Developer",
    "Java Programmer",
    "Software Engineer",
    "Future IT Professional"
];

const typingElement = document.querySelector(".typing");

if (typingElement) {
    let wordIndex = 0;
    let charIndex = 0;
    let deleting = false;

    function typeEffect() {
        const currentWord = words[wordIndex];

        if (deleting) {
            charIndex--;
        } else {
            charIndex++;
        }

        typingElement.textContent =
            currentWord.substring(0, charIndex);

        let speed = deleting ? 50 : 100;

        if (!deleting && charIndex === currentWord.length) {
            deleting = true;
            speed = 1500;
        } else if (deleting && charIndex === 0) {
            deleting = false;
            wordIndex = (wordIndex + 1) % words.length;
            speed = 400;
        }

        setTimeout(typeEffect, speed);
    }

    typeEffect();
}


/* 4. ACTIVE NAVIGATION */

const sections = document.querySelectorAll("section[id]");
const navLinks = document.querySelectorAll(".navbar a");

function updateActiveNavigation() {
    let current = "home";

    sections.forEach(section => {
        const sectionTop = section.offsetTop - 150;

        if (window.scrollY >= sectionTop) {
            current = section.getAttribute("id");
        }
    });

    navLinks.forEach(link => {
        link.classList.toggle(
            "active",
            link.getAttribute("href") === `#${current}`
        );
    });
}

window.addEventListener("scroll", updateActiveNavigation);
updateActiveNavigation();


/* 5. SCROLL REVEAL ANIMATION */

const revealElements = document.querySelectorAll(
    ".section-title, .about-container, .skill-card, " +
    ".timeline-item, .project-card, .certificate-card, " +
    ".learning-card, .contact-container"
);

if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
        entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                    observer.unobserve(entry.target);
                }
            });
        },
        {
            threshold: 0.12
        }
    );

    revealElements.forEach(element => {
        element.classList.add("reveal");
        observer.observe(element);
    });
} else {
    revealElements.forEach(element => {
        element.classList.add("visible");
    });
}


/* 6. BACK TO TOP */

const backTop = document.getElementById("backTop");

if (backTop) {
    function updateBackTop() {
        backTop.classList.toggle("show", window.scrollY > 400);
    }

    window.addEventListener("scroll", updateBackTop);
    updateBackTop();

    backTop.addEventListener("click", event => {
        event.preventDefault();

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    });
}


/* 7. CONTACT FORM */

const contactForm = document.getElementById("contactForm");
const formMessage = document.getElementById("formMessage");

if (contactForm && formMessage) {
    contactForm.addEventListener("submit", event => {
        event.preventDefault();

        const name = document.getElementById("name")?.value.trim();
        const email = document.getElementById("email")?.value.trim();
        const subject = document.getElementById("subject")?.value.trim();
        const message = document.getElementById("message")?.value.trim();

        // ប្តូរទៅ Email ពិតរបស់អ្នក
        const myEmail = "YOUR_EMAIL@example.com";

        if (
            !name ||
            !email ||
            !subject ||
            !message
        ) {
            formMessage.textContent =
                "Please complete all fields.";

            return;
        }

        if (myEmail === "YOUR_EMAIL@example.com") {
            formMessage.textContent =
                "Please configure your email address in script.js.";

            return;
        }

        const mailBody =
            `Name: ${name}\n` +
            `Email: ${email}\n\n` +
            `Message:\n${message}`;

        const mailLink =
            `mailto:${myEmail}` +
            `?subject=${encodeURIComponent(subject)}` +
            `&body=${encodeURIComponent(mailBody)}`;

        formMessage.textContent =
            "Opening your email application...";

        window.location.href = mailLink;
    });
}


/* 8. AUTOMATIC FOOTER YEAR */

const currentYear = document.getElementById("currentYear");

if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
}
