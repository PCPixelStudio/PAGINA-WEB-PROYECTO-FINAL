let pageController;
let revealObserver;
let animationFrameId;
let navigationController;

function initializePage() {
    pageController?.abort();
    revealObserver?.disconnect();
    if (animationFrameId) cancelAnimationFrame(animationFrameId);

    pageController = new AbortController();
    const { signal } = pageController;
    const navToggle = document.querySelector('.nav-toggle');
    const navMenu = document.getElementById('nav-links');

    if (navToggle && navMenu) {
        navToggle.addEventListener('click', () => {
            const isOpen = navMenu.classList.toggle('open');
            navToggle.setAttribute('aria-expanded', isOpen);
        }, { signal });

        navMenu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                navMenu.classList.remove('open');
                navToggle.setAttribute('aria-expanded', 'false');
            }, { signal });
        });
    }

    const navbar = document.querySelector('.navbar');
    if (navbar) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 50) {
                navbar.style.boxShadow = '0 10px 25px rgba(0, 0, 0, 0.8)';
                navbar.style.borderBottomColor = 'rgba(0, 210, 255, 0.6)';
            } else {
                navbar.style.boxShadow = 'none';
                navbar.style.borderBottomColor = 'var(--border)';
            }
        }, { signal });
    }

    const worldToggle = document.getElementById('world-toggle');
    const worldStatus = document.getElementById('world-status');
    const worldBosque = document.querySelector('.world-bosque');
    const worldCuevas = document.querySelector('.world-cuevas');
    let controllingVolt = false;

    function switchWorld(forceVolt = null) {
        if (!worldToggle || !worldBosque || !worldCuevas) return;
        controllingVolt = forceVolt !== null ? forceVolt : !controllingVolt;
        worldBosque.classList.toggle('is-active', !controllingVolt);
        worldCuevas.classList.toggle('is-active', controllingVolt);
        worldToggle.setAttribute('aria-pressed', controllingVolt);

        if (controllingVolt) {
            worldToggle.innerHTML = '<span class="key" aria-hidden="true">Q</span> Cambiar a Nil';
            if (worldStatus) worldStatus.innerHTML = 'Ahora controlas a <strong>Volt</strong>';
        } else {
            worldToggle.innerHTML = '<span class="key" aria-hidden="true">Q</span> Cambiar a Volt';
            if (worldStatus) worldStatus.innerHTML = 'Ahora controlas a <strong>Nil</strong>';
        }
    }

    if (worldToggle && worldBosque && worldCuevas) {
        worldToggle.addEventListener('click', () => switchWorld(), { signal });
        worldBosque.addEventListener('click', () => switchWorld(false), { signal });
        worldCuevas.addEventListener('click', () => switchWorld(true), { signal });

        document.addEventListener('keydown', event => {
            const tagName = document.activeElement?.tagName;
            if ((event.key === 'q' || event.key === 'Q') && !['INPUT', 'TEXTAREA'].includes(tagName)) {
                switchWorld();
            }
        }, { signal });
    }

    const revealEls = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window) {
        revealObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    revealObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });
        revealEls.forEach(element => revealObserver.observe(element));
    } else {
        revealEls.forEach(element => element.classList.add('is-visible'));
    }

    const canvas = document.getElementById('anomaly-canvas');
    const context = canvas?.getContext('2d');
    if (canvas && context) {
        const particles = [];

        function resizeCanvas() {
            if (canvas.parentElement) {
                canvas.width = canvas.parentElement.clientWidth;
                canvas.height = canvas.parentElement.clientHeight;
            }
        }

        window.addEventListener('resize', resizeCanvas, { signal });
        resizeCanvas();

        class Particle {
            constructor() {
                this.x = Math.random() * canvas.width;
                this.y = Math.random() * canvas.height;
                this.size = Math.random() * 3 + 1;
                this.speedX = (Math.random() - 0.5) * 0.7;
                this.speedY = (Math.random() - 0.5) * 0.7;
                this.color = Math.random() > 0.5 ? '#248311' : '#5d9e28';
                this.opacity = Math.random();
                this.fadeSpeed = Math.random() * 0.02 + 0.005;
            }

            update() {
                this.x += this.speedX;
                this.y += this.speedY;
                this.opacity += this.fadeSpeed;
                if (this.opacity >= 1 || this.opacity <= 0.2) this.fadeSpeed = -this.fadeSpeed;
                if (this.x < 0) this.x = canvas.width;
                if (this.x > canvas.width) this.x = 0;
                if (this.y < 0) this.y = canvas.height;
                if (this.y > canvas.height) this.y = 0;
            }

            draw() {
                context.save();
                context.globalAlpha = Math.abs(this.opacity);
                context.fillStyle = this.color;
                context.shadowBlur = 10;
                context.shadowColor = this.color;
                context.fillRect(this.x, this.y, this.size, this.size);
                context.restore();
            }
        }

        for (let index = 0; index < 65; index++) particles.push(new Particle());

        function animate() {
            context.clearRect(0, 0, canvas.width, canvas.height);
            particles.forEach(particle => {
                particle.update();
                particle.draw();
            });
            animationFrameId = requestAnimationFrame(animate);
        }

        animate();
    }
}

async function loadPage(url, addHistory = true) {
    navigationController?.abort();
    navigationController = new AbortController();

    try {
        const response = await fetch(url.href, { signal: navigationController.signal });
        if (!response.ok) throw new Error(`Page request failed: ${response.status}`);

        const markup = await response.text();
        const nextDocument = new DOMParser().parseFromString(markup, 'text/html');
        const nextHeader = nextDocument.querySelector('header');
        const nextMain = nextDocument.querySelector('main');
        const nextFooter = nextDocument.querySelector('footer');
        if (!nextHeader || !nextMain || !nextFooter) throw new Error('Page structure is incomplete');

        pageController?.abort();
        revealObserver?.disconnect();
        if (animationFrameId) cancelAnimationFrame(animationFrameId);

        document.querySelector('header').replaceWith(document.importNode(nextHeader, true));
        document.querySelector('main').replaceWith(document.importNode(nextMain, true));
        document.querySelector('footer').replaceWith(document.importNode(nextFooter, true));

        const currentLightbox = document.querySelector('.lightbox');
        const nextLightbox = nextDocument.querySelector('.lightbox');
        if (currentLightbox) currentLightbox.remove();
        if (nextLightbox) document.body.append(document.importNode(nextLightbox, true));

        document.title = nextDocument.title;
        document.documentElement.lang = nextDocument.documentElement.lang || 'es';
        const nextDescription = nextDocument.querySelector('meta[name="description"]');
        const currentDescription = document.querySelector('meta[name="description"]');
        if (nextDescription && currentDescription) {
            currentDescription.content = nextDescription.content;
        } else if (nextDescription) {
            document.head.append(document.importNode(nextDescription, true));
        } else {
            currentDescription?.remove();
        }

        if (addHistory) history.pushState({ dynamicPage: true }, '', url.href);
        initializePage();

        const main = document.querySelector('main');
        main.classList.add('page-enter');
        if (url.hash) {
            document.getElementById(decodeURIComponent(url.hash.slice(1)))?.scrollIntoView();
        } else {
            window.scrollTo(0, 0);
        }
        main.setAttribute('tabindex', '-1');
        main.focus({ preventScroll: true });
        main.addEventListener('animationend', () => {
            main.classList.remove('page-enter');
            main.removeAttribute('tabindex');
        }, { once: true });
    } catch (error) {
        if (error.name === 'AbortError') return;
        if (addHistory) window.location.assign(url.href);
        else window.location.reload();
    }
}

document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const link = event.target.closest('a[href]');
    if (!link || link.target && link.target !== '_self' || link.hasAttribute('download')) return;

    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin || !/^https?:$/.test(url.protocol)) return;

    if (url.pathname === window.location.pathname && url.search === window.location.search) {
        if (url.hash) {
            const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
            if (target) {
                event.preventDefault();
                history.pushState({ dynamicPage: true }, '', url.href);
                target.scrollIntoView({ behavior: 'smooth' });
            }
        }
        return;
    }

    if (!url.pathname.endsWith('.html') && !url.pathname.endsWith('/')) return;
    event.preventDefault();
    loadPage(url);
});

window.addEventListener('popstate', () => {
    loadPage(new URL(window.location.href), false);
});

document.addEventListener('DOMContentLoaded', initializePage, { once: true });