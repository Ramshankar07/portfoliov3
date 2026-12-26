/**
 * Editorial Single-Page Portfolio Controller
 * Coordinates theme toggling, scroll-spy navigation, category filtering,
 * the Gemini-powered search chatbot, WebMCP AI Agent tools,
 * and the interactive visual "Agent Mode" console.
 */

// ── Theme Handling ──
const THEME_STORAGE_KEY = 'theme';
// --bg-primary per theme (styles.css), for the mobile browser toolbar.
const THEME_TOOLBAR_COLORS = { dark: '#080808', light: '#FAF9F6' };

function applyTheme(theme) {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    // Keep the browser's own UI on the chosen theme rather than the OS one:
    // color-scheme for scrollbars and native controls, theme-color for the
    // toolbar. The inline script in <head> sets both for the first paint.
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_TOOLBAR_COLORS[theme]);
}

function getStoredTheme() {
    try {
        return localStorage.getItem(THEME_STORAGE_KEY);
    } catch {
        return null;
    }
}

function storeTheme(theme) {
    try {
        localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
        // Ignore storage errors
    }
}

function getCurrentTheme() {
    const stored = getStoredTheme();
    if (stored === 'light' || stored === 'dark') {
        return stored;
    }
    // Default to dark mode
    return 'dark';
}

function updateThemeToggleUI(theme) {
    const toggles = document.querySelectorAll('[data-theme-toggle]');
    toggles.forEach(toggle => {
        toggle.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
        const moonIcon = toggle.querySelector('[data-icon="moon"]');
        const sunIcon = toggle.querySelector('[data-icon="sun"]');
        if (moonIcon && sunIcon) {
            if (theme === 'dark') {
                moonIcon.classList.add('hidden');
                sunIcon.classList.remove('hidden');
            } else {
                moonIcon.classList.remove('hidden');
                sunIcon.classList.add('hidden');
            }
        }
    });
}

function initTheme() {
    const theme = getCurrentTheme();
    applyTheme(theme);
    storeTheme(theme);
    updateThemeToggleUI(theme);
}

function setupThemeToggle() {
    const toggles = document.querySelectorAll('[data-theme-toggle]');
    if (!toggles.length) return;

    toggles.forEach(toggle => {
        toggle.addEventListener('click', () => {
            const current = getCurrentTheme();
            const next = current === 'dark' ? 'light' : 'dark';
            applyTheme(next);
            storeTheme(next);
            updateThemeToggleUI(next);
        });
    });
}

// ── Core DOM Setup ──
document.addEventListener('DOMContentLoaded', function() {
    // 1. Initialize Theme
    initTheme();
    setupThemeToggle();

    // 2. Mobile Navigation Toggle Drawer
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileNavMenu = document.getElementById('mobile-nav-menu');

    if (mobileMenuBtn && mobileNavMenu) {
        const setMenuOpen = (open) => {
            mobileNavMenu.classList.toggle('hidden', !open);
            mobileNavMenu.classList.toggle('flex', open);
            mobileMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
            mobileMenuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');

            const spans = mobileMenuBtn.querySelectorAll('span');
            if (spans.length === 3) {
                spans[0].classList.toggle('rotate-45', open);
                spans[0].classList.toggle('translate-y-2', open);
                spans[1].classList.toggle('opacity-0', open);
                spans[2].classList.toggle('-rotate-45', open);
                spans[2].classList.toggle('-translate-y-2', open);
            }
        };

        mobileMenuBtn.addEventListener('click', function() {
            const isOpen = mobileMenuBtn.getAttribute('aria-expanded') === 'true';
            setMenuOpen(!isOpen);
        });

        // Close mobile menu when a nav link is clicked
        const mobileLinks = mobileNavMenu.querySelectorAll('a');
        mobileLinks.forEach(link => {
            link.addEventListener('click', () => setMenuOpen(false));
        });
    }

    // 3. Smooth Scrolling for Navigation Anchor Hashes
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                targetElement.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
                history.pushState(null, null, targetId);
            }
        });
    });

    // 4. Scroll-Spy Navigation Highlighting (IntersectionObserver)
    // Only sections that actually have a nav link are observed. Watching every
    // <section> meant any section without one — a closing piece, an interlude —
    // cleared `.active` from every link while it was onscreen, blanking the
    // whole nav. Filtering here makes adding a section safe by default instead
    // of a footgun documented in DESIGN.md.
    const navLinks = document.querySelectorAll('#nav-links a');
    const navTargets = new Set(
        [...navLinks]
            .map(a => a.getAttribute('href'))
            .filter(h => h && h.startsWith('#'))
            .map(h => h.slice(1))
    );
    const sections = [...document.querySelectorAll('section[id]')]
        .filter(sec => navTargets.has(sec.id));

    if (sections.length && navLinks.length) {
        const observerOptions = {
            root: null,
            rootMargin: '-30% 0px -50% 0px', // Highlights active navigation as sections cross middle viewport
            threshold: 0
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const activeId = entry.target.getAttribute('id');
                    navLinks.forEach(link => {
                        const current = link.getAttribute('href') === `#${activeId}`;
                        link.classList.toggle('active', current);
                        // .active is visual only; aria-current is what tells a
                        // screen reader which section the nav is on.
                        if (current) {
                            link.setAttribute('aria-current', 'true');
                        } else {
                            link.removeAttribute('aria-current');
                        }
                    });
                }
            });
        }, observerOptions);

        sections.forEach(section => observer.observe(section));
    }

    // 5. Client-Side Projects Filtering
    const filterButtons = document.querySelectorAll('.filter-btn');
    const projectCards = document.querySelectorAll('#projects-grid > div');

    if (filterButtons.length && projectCards.length) {
        filterButtons.forEach(button => {
            button.addEventListener('click', function() {
                // Toggle active styles + pressed state for a11y
                filterButtons.forEach(btn => {
                    btn.classList.remove('active');
                    btn.setAttribute('aria-pressed', 'false');
                });
                this.classList.add('active');
                this.setAttribute('aria-pressed', 'true');

                const filter = this.getAttribute('data-filter');

                projectCards.forEach(card => {
                    // A card without data-category used to throw here and kill
                    // filtering for every card; it now shows under "All" only.
                    const categories = (card.dataset.category || '').split(/\s+/);
                    if (filter === 'all' || categories.includes(filter)) {
                        card.style.display = 'block';
                        card.style.opacity = '0';
                        setTimeout(() => {
                            card.style.transition = 'opacity 0.3s ease';
                            card.style.opacity = '1';
                        }, 30);
                    } else {
                        card.style.display = 'none';
                    }
                });
            });
        });
    }

    // 5b. Engineering Notes rails — sideways rows with prev/next controls.
    // The controls stay hidden unless a row actually overflows, so a short
    // row (Research on desktop) shows no dead buttons. aria-disabled rather
    // than disabled, so the end button keeps keyboard focus.
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const notesSection = document.getElementById('blogs');

    const updateRail = track => {
        const group = track.closest('.notes-group');
        const controls = group && group.querySelector('.notes-controls');
        if (!controls) return;
        const max = track.scrollWidth - track.clientWidth;
        const atEnd = track.scrollLeft >= max - 1;
        const [prev, next] = controls.querySelectorAll('.notes-nav[data-dir]');
        controls.hidden = max <= 1;
        track.classList.toggle('is-scrollable', max > 1);
        track.classList.toggle('at-end', atEnd);
        prev.setAttribute('aria-disabled', String(track.scrollLeft <= 1));
        next.setAttribute('aria-disabled', String(atEnd));
    };

    const columnStep = track => {
        const column = track.querySelector('.note + .note');
        return column ? column.offsetWidth : track.clientWidth * 0.8;
    };

    const railResize = new ResizeObserver(entries => entries.forEach(e => updateRail(e.target)));

    if (notesSection) {
        notesSection.querySelectorAll('.notes-track').forEach(track => {
            track.addEventListener('scroll', () => updateRail(track), { passive: true });
            railResize.observe(track);
            updateRail(track);
        });

        notesSection.addEventListener('click', e => {
            const btn = e.target.closest('.notes-nav[data-dir]');
            if (!btn || btn.getAttribute('aria-disabled') === 'true') return;
            const track = btn.closest('.notes-group').querySelector('.notes-track');
            track.scrollBy({
                left: Number(btn.dataset.dir) * columnStep(track),
                behavior: reduceMotion.matches ? 'auto' : 'smooth'
            });
        });
    }

    // 5c. Auto-advance for rows marked data-autoplay: one column every 5s,
    // rewinding to the first column after the last. Pointer, focus and touch
    // never hold it; it only waits while off-screen or in a background tab,
    // and restarts its count after a manual scroll so it does not jump
    // mid-swipe. Reduced motion turns it off; the pause button stops it until
    // pressed again (WCAG 2.2.2 Pause, Stop, Hide).
    const AUTOPLAY_MS = 5000;

    document.querySelectorAll('.notes-track[data-autoplay]').forEach(track => {
        const group = track.closest('.notes-group');
        const toggle = group.querySelector('.notes-play');
        if (!toggle || reduceMotion.matches) return;

        let stopped = false;
        let onScreen = false;
        let timer = null;

        const advance = () => {
            const max = track.scrollWidth - track.clientWidth;
            if (max > 1) {
                const atEnd = track.scrollLeft >= max - 1;
                track.scrollTo({
                    left: atEnd ? 0 : track.scrollLeft + columnStep(track),
                    behavior: 'smooth'
                });
            }
            schedule();
        };

        const schedule = () => {
            clearTimeout(timer);
            const running = !stopped && onScreen && !document.hidden;
            timer = running ? setTimeout(advance, AUTOPLAY_MS) : null;
        };

        toggle.hidden = false;
        toggle.addEventListener('click', () => {
            stopped = !stopped;
            toggle.toggleAttribute('data-stopped', stopped);
            toggle.setAttribute('aria-pressed', String(stopped));
            schedule();
        });

        track.addEventListener('scroll', schedule, { passive: true });
        document.addEventListener('visibilitychange', schedule);

        new IntersectionObserver(([entry]) => {
            onScreen = entry.isIntersecting;
            schedule();
        }, { threshold: 0.5 }).observe(track);
    });

    // 11. Right-margin scroll-progress rail
    setupScrollProgress();

    // 12. Section motion
    setupSectionMotion();
    setupSectionMarks();
});

// ── Margin Scroll-Progress Rail ──
function setupScrollProgress() {
    const fill = document.getElementById('rail-progress');
    if (!fill) return;

    let ticking = false;
    const update = () => {
        const doc = document.documentElement;
        const max = doc.scrollHeight - doc.clientHeight;
        const ratio = max > 0 ? Math.min(Math.max(doc.scrollTop / max, 0), 1) : 0;
        fill.style.transform = 'scaleY(' + ratio.toFixed(4) + ')';
        ticking = false;
    };

    // One rAF-coalesced scheduler for every trigger, so a resize that arrives
    // in the same frame as a scroll still costs a single measurement.
    const schedule = () => {
        if (!ticking) {
            ticking = true;
            window.requestAnimationFrame(update);
        }
    };

    window.addEventListener('scroll', schedule, { passive: true });

    // The ratio is a function of document height as well as scroll offset, so
    // anything that reflows the page invalidates it. Filtering the project
    // grid or opening the agent dashboard changes the height without emitting
    // a scroll event, which used to leave the rail showing a stale depth until
    // the next scroll. Observing the body covers those and window resizes both.
    window.addEventListener('resize', schedule);
    if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(schedule).observe(document.body);
    }

    update();
}

/* ══════════════════════════════════════════════════════════════════
   SECTION MOTION — three systems, each one-way and fail-visible.
   Resting state is always the finished state; the observer adds a class to
   replay arrival. If JS or the observer never runs, the page is simply
   already there rather than blank — the failure mode that hid five of seven
   job cards before.
   ══════════════════════════════════════════════════════════════════ */
/* Section marks: one drawing per section title, scrubbed by scroll rather
   than played once. Progress is measured the way view() measures `cover` —
   0 as the mark's top enters at the bottom of the viewport, 1 as its bottom
   leaves at the top — so everything reverses exactly when scrolling back up.
   --draw builds the strokes by the time the mark reaches the middle of the
   screen; --fade lifts it in on entry and lowers it as it nears the nav.
   Fully drawn and fully in, .is-live starts its second, looping motion
   (styles.css), with a little hysteresis so it never flickers on the
   threshold. Reduced motion leaves the resting state: finished, no loops. */
function setupSectionMarks() {
    const marks = [...document.querySelectorAll('.section-mark')];
    if (!marks.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ramp = (v, from, to) => Math.min(1, Math.max(0, (v - from) / (to - from)));
    // Scroll is linear; the drawing should not be. Strokes and the slide-in
    // decelerate into place, and the exit accelerates away.
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);
    const easeIn = (t) => t * t * t;
    let queued = false;

    const paint = () => {
        queued = false;
        const vh = window.innerHeight;
        marks.forEach((mark) => {
            const r = mark.getBoundingClientRect();
            const p = (vh - r.top) / (vh + r.height);
            const draw = easeOut(ramp(p, 0.06, 0.42));
            const fade = easeOut(ramp(p, 0.02, 0.2)) * (1 - easeIn(ramp(p, 0.74, 0.94)));
            mark.style.setProperty('--draw', draw.toFixed(3));
            mark.style.setProperty('--fade', fade.toFixed(3));
            const live = mark.classList.contains('is-live');
            mark.classList.toggle('is-live', live ? fade > 0.97 && draw > 0.97 : fade > 0.999 && draw > 0.999);
        });
    };

    const queue = () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(paint);
    };

    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    paint();
}

function setupSectionMotion() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!('IntersectionObserver' in window)) return;

    const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
            if (!e.isIntersecting) return;
            e.target.classList.add('is-in');
            io.unobserve(e.target);
        });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });

    // 1. Section rules draw ink over their existing hairline track.
    document.querySelectorAll('main section > h2').forEach((h2) => {
        h2.classList.add('rule-draw');
        io.observe(h2);
    });

    // 2. Cards arrive in a light stagger — but only the ones actually below
    // the fold get hidden first. Hiding a card that is already on screen buys
    // a flash and nothing else, and hiding one that never gets observed is how
    // content disappears.
    const fold = window.innerHeight * 0.9;
    let staggerIndex = 0;
    document.querySelectorAll('#projects-grid > div').forEach((card) => {
        if (card.getBoundingClientRect().top <= fold) return;
        card.classList.add('card-rise');
        card.style.setProperty('--rise-delay', (staggerIndex++ % 4) * 70 + 'ms');
        io.observe(card);
    });

    // Failsafe: whatever is still hidden after four seconds gets shown. No
    // observer bug, scroll anchor, or restored session should be able to leave
    // a project card blank.
    setTimeout(() => {
        document.querySelectorAll('.card-rise:not(.is-in)').forEach((el) => el.classList.add('is-in'));
    }, 4000);

    // 3. Metric callouts count to their value.
    const counters = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
            if (!e.isIntersecting) return;
            countUp(e.target);
            counters.unobserve(e.target);
        });
    }, { threshold: 0.6 });
    document.querySelectorAll('.proj-metric__value').forEach((el) => counters.observe(el));
}

// Animates the leading number(s) of a metric, leaving units and suffixes
// alone. Ranges ("79–83") advance together so the label never reads as a
// contradiction mid-count. Tabular figures mean the box never reflows.
function countUp(el) {
    const node = [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
    if (!node) return;
    const raw = node.textContent;
    const m = raw.match(/^(\s*)(\d+(?:\.\d+)?)(\s*[–—-]\s*(\d+(?:\.\d+)?))?(.*)$/s);
    if (!m) return;

    const [, lead, aStr, rangeSep, bStr, tail] = m;
    const a = parseFloat(aStr);
    const b = bStr !== undefined ? parseFloat(bStr) : null;
    const decimals = (aStr.split('.')[1] || '').length;
    const fmt = (v) => v.toFixed(decimals);

    const dur = 900;
    const t0 = performance.now();
    function tick(now) {
        const p = Math.min(1, (now - t0) / dur);
        const e = 1 - Math.pow(1 - p, 3); // ease-out cubic
        let out = lead + fmt(a * e);
        if (b !== null) out += rangeSep.replace(/\d+(?:\.\d+)?/, '') + fmt(b * e);
        node.textContent = out + tail;
        if (p < 1) requestAnimationFrame(tick);
        else node.textContent = raw;
    }
    node.textContent = lead + fmt(0) + (b !== null ? rangeSep.replace(/\d+(?:\.\d+)?/, '') + fmt(0) : '') + tail;
    requestAnimationFrame(tick);
}

