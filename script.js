let pageController;
let revealObserver;
let animationFrameId;
let navigationController;
let canvasResizeObserver;
let parallaxFrameId;

function initializePage() {
    pageController?.abort();
    revealObserver?.disconnect();
    canvasResizeObserver?.disconnect();
    if (animationFrameId) cancelAnimationFrame(animationFrameId);
    if (parallaxFrameId) cancelAnimationFrame(parallaxFrameId);
    animationFrameId = 0;
    parallaxFrameId = 0;
    document.body.classList.remove('lightbox-open');

    pageController = new AbortController();
    const { signal } = pageController;
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const navToggle = document.querySelector('.nav-toggle');
    const navMenu = document.getElementById('nav-links');

    if (navMenu && !navMenu.querySelector('.nav-main')) {
        const cta = navMenu.querySelector('.nav-cta');
        const primaryItems = [...navMenu.children].filter(item => item !== cta);
        const mainItem = document.createElement('li');
        const mainLinks = document.createElement('ul');
        mainItem.className = 'nav-main';
        mainLinks.className = 'nav-center';
        mainLinks.setAttribute('aria-label', 'Secciones');
        primaryItems.forEach(item => mainLinks.append(item));
        mainItem.append(mainLinks);
        navMenu.prepend(mainItem);

        const worldItem = document.createElement('li');
        worldItem.className = 'nav-world-item';
        worldItem.innerHTML = '<button class="nav-world-toggle" type="button" aria-pressed="false" aria-label="Cambiar a Subsuelo · Volt"><span class="nav-world-label">Superficie · Nil</span><span class="key" aria-hidden="true">Q</span></button>';
        navMenu.insertBefore(worldItem, cta || null);
    }

    if (navToggle && navMenu) {
        navToggle.addEventListener('click', () => {
            const isOpen = navMenu.classList.toggle('open');
            navToggle.setAttribute('aria-expanded', isOpen);
            navToggle.setAttribute('aria-label', isOpen ? 'Cerrar menú' : 'Abrir menú');
            navToggle.textContent = isOpen ? '×' : '☰';
        }, { signal });

        navMenu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                navMenu.classList.remove('open');
                navToggle.setAttribute('aria-expanded', 'false');
                navToggle.setAttribute('aria-label', 'Abrir menú');
                navToggle.textContent = '☰';
            }, { signal });
        });
    }

    const headerWorldToggle = document.querySelector('.nav-world-toggle');
    const worldStatus = document.getElementById('world-status');
    const worldBosque = document.querySelector('.world-bosque');
    const worldCuevas = document.querySelector('.world-cuevas');
    let controllingVolt = false;

    function switchWorld(forceVolt = null) {
        controllingVolt = forceVolt !== null ? forceVolt : !controllingVolt;
        worldBosque?.classList.toggle('is-active', !controllingVolt);
        worldCuevas?.classList.toggle('is-active', controllingVolt);
        document.querySelectorAll('.world-select').forEach(button => {
            button.setAttribute('aria-pressed', String(button.dataset.worldChoice === (controllingVolt ? 'volt' : 'nil')));
        });
        if (headerWorldToggle) {
            headerWorldToggle.setAttribute('aria-pressed', String(controllingVolt));
            headerWorldToggle.setAttribute('aria-label', `Mundo activo: ${controllingVolt ? 'Subsuelo · Volt' : 'Superficie · Nil'}. Cambiar con Q`);
            headerWorldToggle.querySelector('.nav-world-label').textContent = controllingVolt ? 'Subsuelo · Volt' : 'Superficie · Nil';
        }
        if (worldStatus) worldStatus.querySelector('strong').textContent = controllingVolt ? 'Subsuelo · Volt' : 'Superficie · Nil';
    }

    headerWorldToggle?.addEventListener('click', () => switchWorld(), { signal });
    document.querySelectorAll('.world-select').forEach(button => {
        button.addEventListener('click', () => switchWorld(button.dataset.worldChoice === 'volt'), { signal });
    });
    document.addEventListener('keydown', event => {
        const target = event.target;
        if ((event.key === 'q' || event.key === 'Q') && !document.body.classList.contains('lightbox-open') && !target.closest?.('input, textarea, select, [contenteditable="true"]')) {
            switchWorld();
        }
    }, { signal });

    const revealEls = document.querySelectorAll('.reveal');
    const headlineEls = document.querySelectorAll('.hero-tagline, .page-head h1, .section-head h2, .studio-panel h2');
    if ('IntersectionObserver' in window && !motionPreference.matches) {
        revealObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    entry.target.classList.add('is-headline-visible');
                    revealObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });
        revealEls.forEach(element => revealObserver.observe(element));
        headlineEls.forEach(element => revealObserver.observe(element));
    } else {
        revealEls.forEach(element => element.classList.add('is-visible'));
        headlineEls.forEach(element => element.classList.add('is-headline-visible'));
    }
    motionPreference.addEventListener('change', event => {
        if (!event.matches) return;
        revealObserver?.disconnect();
        revealEls.forEach(element => element.classList.add('is-visible'));
        headlineEls.forEach(element => element.classList.add('is-headline-visible'));
    }, { signal });

    const parallaxLayer = document.querySelector('.hero-parallax');
    const parallaxMedia = motionPreference;
    const parallaxViewport = window.matchMedia('(max-width: 700px)');
    if (parallaxLayer) {
        const updateParallax = () => {
            parallaxFrameId = 0;
            if (parallaxMedia.matches || parallaxViewport.matches) {
                parallaxLayer.style.transform = '';
                return;
            }
            const offset = Math.min(window.scrollY * -0.1, 0);
            parallaxLayer.style.transform = `translate3d(0, ${Math.max(offset, -56)}px, 0) scale(1.08)`;
        };
        const scheduleParallax = () => {
            if (!parallaxFrameId) parallaxFrameId = requestAnimationFrame(updateParallax);
        };
        window.addEventListener('scroll', scheduleParallax, { passive: true, signal });
        window.addEventListener('resize', scheduleParallax, { passive: true, signal });
        parallaxMedia.addEventListener('change', scheduleParallax, { signal });
        parallaxViewport.addEventListener('change', scheduleParallax, { signal });
        scheduleParallax();
    }

    const lightboxTriggers = '.story-img, .cta-poster, .character-sprite, .devlog-entry figure img, .card-img-top';
    let lightbox = document.getElementById('lightbox');
    if (!lightbox) {
        lightbox = document.createElement('div');
        lightbox.id = 'lightbox';
        lightbox.className = 'lightbox';
        lightbox.setAttribute('role', 'dialog');
        lightbox.setAttribute('aria-modal', 'true');
        lightbox.setAttribute('aria-label', 'Imagen ampliada');
        lightbox.tabIndex = -1;
        lightbox.innerHTML = '<button class="lightbox-close" type="button" aria-label="Cerrar imagen">×</button><img alt="" width="1" height="1"><p></p>';
        document.body.append(lightbox);
    }
    lightbox.hidden = true;
    const lightboxImage = lightbox.querySelector('img');
    const lightboxCaption = lightbox.querySelector('p');
    const lightboxClose = lightbox.querySelector('.lightbox-close');
    let lastLightboxTrigger;

    function closeLightbox() {
        if (lightbox.hidden) return;
        lightbox.hidden = true;
        document.body.classList.remove('lightbox-open');
        lastLightboxTrigger?.focus();
    }

    function openLightbox(trigger) {
        lastLightboxTrigger = trigger;
        lightboxImage.src = trigger.currentSrc || trigger.src;
        lightboxImage.alt = trigger.alt || '';
        lightboxImage.width = trigger.naturalWidth || Number(trigger.getAttribute('width')) || 1;
        lightboxImage.height = trigger.naturalHeight || Number(trigger.getAttribute('height')) || 1;
        lightboxCaption.textContent = trigger.closest('figure')?.querySelector('figcaption')?.textContent.trim() || trigger.alt || '';
        lightbox.hidden = false;
        document.body.classList.add('lightbox-open');
        lightboxClose.focus();
    }

    document.addEventListener('click', event => {
        const trigger = event.target.closest(lightboxTriggers);
        if (trigger) {
            openLightbox(trigger);
            return;
        }
        if (event.target === lightbox || event.target === lightboxClose) closeLightbox();
    }, { signal });

    document.addEventListener('keydown', event => {
        const trigger = event.target.closest?.(lightboxTriggers);
        if (trigger && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            openLightbox(trigger);
        }
    }, { signal });

    lightbox.addEventListener('keydown', event => {
        if (event.key === 'Escape') closeLightbox();
        if (event.key === 'Tab') {
            event.preventDefault();
            lightboxClose.focus();
        }
    }, { signal });

    document.querySelectorAll('.card').forEach(card => {
        let bounds;
        card.addEventListener('pointerenter', () => {
            bounds = card.getBoundingClientRect();
        }, { signal });
        card.addEventListener('pointermove', event => {
            if (!bounds) return;
            card.style.setProperty('--mx', `${event.clientX - bounds.left}px`);
            card.style.setProperty('--my', `${event.clientY - bounds.top}px`);
        }, { signal });
        card.addEventListener('pointerleave', () => {
            bounds = null;
            card.style.removeProperty('--mx');
            card.style.removeProperty('--my');
        }, { signal });
    });

    document.querySelectorAll(lightboxTriggers).forEach(image => {
        image.dataset.lightbox = 'true';
        image.tabIndex = 0;
        image.setAttribute('role', 'button');
        image.setAttribute('aria-haspopup', 'dialog');
        image.setAttribute('aria-label', `Ampliar imagen: ${image.alt || 'imagen del juego'}`);
    });

    const canvas = document.getElementById('anomaly-canvas');
    const context = canvas?.getContext('2d');
    if (canvas && context) {
        const particles = [];
        const resizeCanvas = (width = canvas.parentElement?.getBoundingClientRect().width, height = canvas.parentElement?.getBoundingClientRect().height) => {
            if (!width || !height) return;
            const nextWidth = Math.round(width);
            const nextHeight = Math.round(height);
            if (canvas.width !== nextWidth) canvas.width = nextWidth;
            if (canvas.height !== nextHeight) canvas.height = nextHeight;
        };

        if ('ResizeObserver' in window && canvas.parentElement) {
            canvasResizeObserver = new ResizeObserver(entries => {
                const { width, height } = entries[0].contentRect;
                resizeCanvas(width, height);
            });
            canvasResizeObserver.observe(canvas.parentElement);
        }
        window.addEventListener('resize', () => resizeCanvas(), { passive: true, signal });
        resizeCanvas();

        class Particle {
            constructor() {
                this.x = Math.random() * canvas.width;
                this.y = Math.random() * canvas.height;
                this.size = Math.random() * 3 + 1;
                this.speedX = (Math.random() - 0.5) * 0.7;
                this.speedY = (Math.random() - 0.5) * 0.7;
                this.color = Math.random() > 0.5 ? '#00d2ff' : '#ff8c42';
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
            if (motionPreference.matches) {
                animationFrameId = 0;
                context.clearRect(0, 0, canvas.width, canvas.height);
                return;
            }
            context.clearRect(0, 0, canvas.width, canvas.height);
            particles.forEach(particle => {
                particle.update();
                particle.draw();
            });
            animationFrameId = requestAnimationFrame(animate);
        }

        const syncCanvasMotion = () => {
            if (motionPreference.matches) {
                if (animationFrameId) cancelAnimationFrame(animationFrameId);
                animationFrameId = 0;
                context.clearRect(0, 0, canvas.width, canvas.height);
            } else if (!animationFrameId) {
                animationFrameId = requestAnimationFrame(animate);
            }
        };
        motionPreference.addEventListener('change', syncCanvasMotion, { signal });
        syncCanvasMotion();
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
        canvasResizeObserver?.disconnect();
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        if (parallaxFrameId) cancelAnimationFrame(parallaxFrameId);
        animationFrameId = 0;
        parallaxFrameId = 0;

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