/* Cinematic neon flow-field canvas background */
(() => {
    const canvas = document.getElementById('bg-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let width = 0, height = 0, dpr = Math.min(2, window.devicePixelRatio || 1);
    let animationId;

    const colors = [
        'rgba(176, 38, 255, 0.85)',   // purple
        'rgba(0, 212, 255, 0.85)',    // teal/cyan
        'rgba(102, 153, 255, 0.85)'   // blue
    ];

    const PARTICLE_COUNT_BASE = 90; // scales with area
    let particles = [];

    function resize() {
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        initParticles();
    }

    function initParticles() {
        const count = Math.max(40, Math.floor((width * height) / 22000));
        particles = new Array(Math.min(count, 140)).fill(0).map(() => new Particle());
    }

    // Smooth noise via layered sin
    function flow(x, y, t) {
        return Math.sin(x * 0.002 + t * 0.4) + Math.cos(y * 0.0025 - t * 0.35);
    }

    class Particle {
        constructor() {
            this.reset(true);
        }
        reset(randomPos = false) {
            this.x = randomPos ? Math.random() * width : (Math.random() < 0.5 ? 0 : width);
            this.y = randomPos ? Math.random() * height : Math.random() * height;
            this.speed = 0.4 + Math.random() * 0.8;
            this.size = 0.6 + Math.random() * 1.8;
            this.hue = colors[(Math.random() * colors.length) | 0];
        }
        step(t) {
            const angle = flow(this.x, this.y, t) * Math.PI;
            this.x += Math.cos(angle) * this.speed;
            this.y += Math.sin(angle) * this.speed;
            if (this.x < -10 || this.x > width + 10 || this.y < -10 || this.y > height + 10) this.reset();
            glowDot(this.x, this.y, this.size, this.hue);
        }
    }

    function glowDot(x, y, r, color) {
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, r * 8);
        gradient.addColorStop(0, color);
        gradient.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x, y, r * 8, 0, Math.PI * 2);
        ctx.fill();
    }

    function draw(t) {
        // subtle trail for cinematic look
        ctx.fillStyle = 'rgba(11,11,15,0.08)';
        ctx.fillRect(0, 0, width, height);
        particles.forEach(p => p.step(t * 0.001));
        animationId = requestAnimationFrame(draw);
    }

    const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    function start() {
        if (mqReduced.matches) return; // respect reduced motion
        cancelAnimationFrame(animationId);
        ctx.clearRect(0, 0, width, height);
        draw(0);
    }
    function stop() { cancelAnimationFrame(animationId); }

    window.addEventListener('resize', resize);
    resize();
    start();
    mqReduced.addEventListener?.('change', () => {
        if (mqReduced.matches) stop(); else start();
    });
})();

/* Reveal on scroll */
const revealElements = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.15 });

revealElements.forEach(el => revealObserver.observe(el));

/* Smooth scroll for nav links (native behavior via CSS, but ensure offset for sticky header) */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
        const href = anchor.getAttribute('href');
        if (!href || href === '#') return;
        const target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        const y = target.getBoundingClientRect().top + window.pageYOffset - 70;
        window.scrollTo({ top: y, behavior: 'smooth' });
        const nav = document.querySelector('.nav-links');
        if (nav && nav.classList.contains('open')) nav.classList.remove('open');
    });
});

/* Active nav link highlighting */
const sections = Array.from(document.querySelectorAll('section[id]'));
const navLinks = Array.from(document.querySelectorAll('.nav-links a'));

const setActiveLink = () => {
    let current = sections[0]?.id;
    const scrollPos = window.scrollY + 120;
    sections.forEach(sec => {
        const top = sec.offsetTop;
        const bottom = top + sec.offsetHeight;
        if (scrollPos >= top && scrollPos < bottom) current = sec.id;
    });
    navLinks.forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === `#${current}`);
    });
};

window.addEventListener('scroll', setActiveLink);
window.addEventListener('load', setActiveLink);

/* Mobile nav toggle */
const toggleBtn = document.querySelector('.nav-toggle');
const navMenu = document.querySelector('.nav-links');
if (toggleBtn && navMenu) {
    toggleBtn.addEventListener('click', () => {
        const expanded = toggleBtn.getAttribute('aria-expanded') === 'true';
        toggleBtn.setAttribute('aria-expanded', String(!expanded));
        navMenu.classList.toggle('open');
    });
}
