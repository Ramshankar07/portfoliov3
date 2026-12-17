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

    // 6. Search Chatbot Form Handling (WebMCP Interceptor)
    const searchForm = document.getElementById('chat-search-form');
    if (searchForm) {
        searchForm.addEventListener('submit', function(e) {
            // Check if triggered by WebMCP agent invocation
            if (e.agentInvoked) {
                e.preventDefault();
                const queryVal = document.getElementById('chat-input').value.trim();
                if (!queryVal) {
                    e.respondWith(Promise.resolve("Error: Search query cannot be empty."));
                    return;
                }

                // Same request path, timeout and failure wording as the
                // visitor's search box; the agent receives the text either way.
                const resultPromise = askPortfolio(queryVal)
                    .then(answer => {
                        showNotification('Semantic query dispatched via WebMCP agent call!', 'success');
                        return answer;
                    })
                    .catch(err => `Error: ${err.message}`);

                e.respondWith(resultPromise);
            }
        });
    }

    // 9. Initialize Search Chatbot Client
    new PortfolioChatbot();

    // 10. Interactive visual Agent Mode Dashboard Controller
    setupAgentModeDashboard();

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

// ── Notification Alert Toast ──
function showNotification(message, type) {
    const existing = document.querySelectorAll('.notification');
    existing.forEach(n => n.remove());
    
    const notification = document.createElement('div');
    notification.className = `notification fixed top-24 right-6 z-50 p-4 rounded-xl shadow-2xl transform transition-all duration-300 translate-x-[150%] max-w-sm font-medium text-sm`;
    
    if (type === 'success') {
        notification.classList.add('bg-black', 'text-white', 'border', 'border-neutral-800', 'dark:bg-white', 'dark:text-black');
    } else {
        notification.classList.add('bg-red-600', 'text-white');
    }
    
    notification.textContent = message;
    document.body.appendChild(notification);
    
    // Slide in
    setTimeout(() => {
        notification.classList.remove('translate-x-[150%]');
    }, 50);
    
    // Slide out and remove
    setTimeout(() => {
        notification.classList.add('translate-x-[150%]');
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 4500);
}

// ── Portfolio search request ──
// The visitor's search box and the WebMCP `search-portfolio` tool share this
// one path, so both get the same timeout and the same failure wording. The
// Worker is still the staging deployment (PRODUCT.md, Open Decisions).
const CHATBOT_API = 'https://portfolio-chatbot-staging.picographer0214.workers.dev';
const SEARCH_TIMEOUT_MS = 20000;

// Each failure names what happened and what to do next. A failed query is
// never cleared from the field, so "press Enter" is a real retry.
const SEARCH_FAILURES = {
    timeout: {
        title: 'Search timed out',
        message: 'The search took longer than 20 seconds, so it was stopped. Your question is still in the box: press Enter to try again.',
    },
    offline: {
        title: 'You are offline',
        message: 'This device has no connection. Reconnect, then press Enter to run the search again.',
    },
    network: {
        title: 'Search service unreachable',
        message: 'The search service could not be reached. Check your connection, then press Enter to try again.',
    },
    'rate-limited': {
        title: 'Too many searches',
        message: 'Too many searches in a short time. Wait a minute, then press Enter to try again.',
    },
    server: {
        title: 'Search service error',
        message: 'The search service failed on its side. Try again in a moment, or scroll on: projects, experience and contact details are all on this page.',
    },
    rejected: {
        title: 'Question not accepted',
        message: 'The search service would not take this question. Try rephrasing it.',
    },
    empty: {
        title: 'No answer',
        message: 'The search came back without an answer. Try rephrasing the question.',
    },
};

class SearchError extends Error {
    constructor(kind, cause) {
        super(SEARCH_FAILURES[kind].message, { cause });
        this.kind = kind;
    }
}

async function askPortfolio(query) {
    // The signal covers the body read too, so a response that stalls
    // mid-stream still ends at the timeout instead of spinning forever.
    const signal = AbortSignal.timeout(SEARCH_TIMEOUT_MS);
    const timedOut = (err) => err?.name === 'TimeoutError' || signal.aborted;

    let response;
    try {
        response = await fetch(`${CHATBOT_API}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: query, useGemini: true }),
            signal,
        });
    } catch (err) {
        if (timedOut(err)) throw new SearchError('timeout', err);
        throw new SearchError(navigator.onLine === false ? 'offline' : 'network', err);
    }

    if (!response.ok) {
        const kind = response.status === 429 ? 'rate-limited'
            : response.status >= 500 ? 'server'
            : 'rejected';
        throw new SearchError(kind, new Error(`HTTP ${response.status}`));
    }

    let data;
    try {
        data = await response.json();
    } catch (err) {
        throw new SearchError(timedOut(err) ? 'timeout' : 'server', err);
    }

    const answer = typeof data?.response === 'string' ? data.response.trim() : '';
    if (!answer) throw new SearchError('empty');
    return answer;
}

// ── Search Chatbot Widget Class ──
class PortfolioChatbot {
    constructor() {
        this.isLoading = false;
        this.initializeElements();
        this.bindEvents();
    }

    initializeElements() {
        this.chatSearchForm = document.getElementById('chat-search-form');
        this.chatInput = document.getElementById('chat-input');
        this.chatSend = document.getElementById('chat-send');
        this.chatStatus = document.getElementById('chat-status');
        this.resultDialog = document.getElementById('search-result-modal');
    }

    bindEvents() {
        this.chatSearchForm?.addEventListener('submit', (e) => {
            // Prevent normal submission from reloading the page
            e.preventDefault();
            if (!e.agentInvoked) {
                this.sendMessage();
            }
        });

        // No autofocus on load. Focusing the field 600ms in put keyboard and
        // screen-reader users past the skip link and the nav before they had
        // chosen anything: the first Tab landed on the search button, and the
        // nav was ~40 stops away. (On phones it also scrolled the page and
        // raised the keyboard, which is why it was already desktop-only.)

        this.restoreLightDismiss();
    }

    // closedby="any" closes the dialog on a click outside it. Where the
    // attribute is unsupported (Safari), Escape and the buttons still work;
    // this puts the outside click back.
    restoreLightDismiss() {
        const dialog = this.resultDialog;
        if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;
        // Test the pointer position, not event.target: the dialog is also the
        // target for clicks on its own padding.
        const outside = (e) => {
            const r = dialog.getBoundingClientRect();
            return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        };
        // Press and release both outside, so a text-selection drag that ends
        // on the backdrop does not dismiss the answer.
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e); });
        dialog.addEventListener('pointerup', (e) => {
            if (pressedOutside && outside(e)) dialog.close();
        });
    }

    async sendMessage() {
        const query = this.chatInput?.value.trim();
        if (!query || this.isLoading) return;

        this.setLoading(true);
        try {
            const answer = await askPortfolio(query);
            this.showResult(answer);
            this.chatInput.value = '';
        } catch (error) {
            console.error('Chatbot search error:', error);
            const failure = SEARCH_FAILURES[error?.kind] ?? SEARCH_FAILURES.network;
            this.showResult(failure.message, failure.title);
        } finally {
            this.setLoading(false);
        }
    }

    showResult(message, title = 'Search Insights') {
        const dialog = this.resultDialog;
        if (!dialog) return;

        dialog.querySelector('#search-result-title').textContent = title;
        // The reply is model output, and a prompt can steer it into emitting
        // markup (<img onerror>…), so it goes in as text, never as HTML.
        // whitespace-pre-wrap on the container keeps its line breaks.
        dialog.querySelector('#search-result-body').textContent = String(message ?? '');

        // showModal() makes the page inert, holds focus inside, closes on
        // Escape, and on close returns focus to the field or button the search
        // came from, without scrolling. aria-describedby reads the answer out.
        if (!dialog.open) dialog.showModal();
        dialog.scrollTop = 0;
    }

    setLoading(loading) {
        this.isLoading = loading;
        this.chatSearchForm?.setAttribute('aria-busy', String(loading));
        if (this.chatStatus) this.chatStatus.textContent = loading ? 'Searching…' : '';
        if (this.chatSend) {
            // aria-disabled, not disabled: disabling the focused button drops
            // keyboard focus to <body>, and the dialog would then hand focus
            // back there on close. isLoading already blocks a second submit.
            this.chatSend.setAttribute('aria-disabled', String(loading));
            this.chatSend.innerHTML = loading
                ? '<i class="fas fa-spinner fa-spin text-xs" aria-hidden="true"></i>'
                : '<i class="fas fa-paper-plane text-xs" aria-hidden="true"></i>';
        }
    }
}

// ── Visual Agent Mode Dashboard Control ──
function setupAgentModeDashboard() {
    const toggleBtn = document.getElementById('agent-mode-toggle');
    const overlay = document.getElementById('agent-mode-overlay');
    const closeBtn = document.getElementById('close-agent-mode');
    const copyBtn = document.getElementById('copy-prompt-btn');

    if (!toggleBtn || !overlay) return;

    // The overlay is a modal dialog. Before this it was a div that appeared:
    // focus never entered it, the eight controls behind it stayed tabbable and
    // invisible, Escape did nothing, and the only way out was a mouse click on
    // the backdrop or a 20x25px close button. Keyboard and screen-reader users
    // were simply stuck.
    const FOCUSABLE = 'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';
    let lastFocused = null;

    const focusablesIn = () =>
        [...overlay.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);

    const showOverlay = () => {
        lastFocused = document.activeElement;
        overlay.classList.remove('hidden');
        document.body.classList.add('overflow-hidden'); // Block page scroll
        toggleBtn.setAttribute('aria-expanded', 'true');
        // Land on the panel itself rather than the close button, so a screen
        // reader announces the dialog and its title before its first control.
        overlay.focus({ preventScroll: true });
    };

    const hideOverlay = () => {
        overlay.classList.add('hidden');
        document.body.classList.remove('overflow-hidden');
        toggleBtn.setAttribute('aria-expanded', 'false');
        // Return focus where it came from; otherwise it falls to <body> and the
        // next Tab restarts at the top of the page.
        (lastFocused || toggleBtn).focus({ preventScroll: true });
        lastFocused = null;
    };

    const isOpen = () => !overlay.classList.contains('hidden');

    toggleBtn.addEventListener('click', showOverlay);
    closeBtn?.addEventListener('click', hideOverlay);

    // Close on clicking overlay background
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) hideOverlay();
    });

    document.addEventListener('keydown', (e) => {
        if (!isOpen()) return;

        if (e.key === 'Escape') {
            e.preventDefault();
            hideOverlay();
            return;
        }

        if (e.key !== 'Tab') return;

        // Trap: cycle within the dialog instead of walking the page behind it.
        const items = focusablesIn();
        if (!items.length) { e.preventDefault(); return; }
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement;

        if (!overlay.contains(active)) {
            e.preventDefault();
            (e.shiftKey ? last : first).focus();
        } else if (e.shiftKey && active === first) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && active === last) {
            e.preventDefault();
            first.focus();
        }
    });

    // Copy the hosted agents.txt file. The instructions are no longer inlined
    // in the page, so crawlers do not pick up a second hidden profile.
    copyBtn?.addEventListener('click', async () => {
        let copied = false;
        try {
            const response = await fetch('agents.txt');
            if (!response.ok) throw new Error('agents.txt missing');
            const text = await response.text();
            try {
                await navigator.clipboard.writeText(text);
                copied = true;
            } catch {
                const fallback = document.createElement('textarea');
                fallback.value = text;
                fallback.setAttribute('readonly', '');
                fallback.style.position = 'fixed';
                fallback.style.left = '-9999px';
                document.body.appendChild(fallback);
                fallback.select();
                copied = document.execCommand('copy');
                fallback.remove();
            }
        } catch {
            copied = false;
        }

        if (copied) {
            showNotification('agents.txt copied to clipboard!', 'success');
        } else {
            showNotification('Copy failed. Open agents.txt and copy it from there.', 'error');
        }
    });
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

