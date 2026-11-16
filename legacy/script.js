/*
 * Plain HTML/CSS/JS runtime for the portfolio page.
 * Replaces everything the Framer hydration bundle used to do:
 *   - navbar open/close (Framer variant swap)
 *   - FAQ accordion (Framer variant swap + icon/border-radius changes)
 *   - scroll-in reveals for the work cards
 *   - looping logo marquees (SSR captured them mid-animation)
 *   - video play/pause, dimmed-icon hovers, in-page anchor scrolling
 */
(function () {
    'use strict';

    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function all(selector, root) {
        return Array.prototype.slice.call((root || document).querySelectorAll(selector));
    }

    function on(el, type, fn) {
        if (el) el.addEventListener(type, fn);
    }

    /* ------------------------------------------------------------------
     * Navbar — open/close
     * Framer swapped .framer-v-y9wvyc (closed) with .framer-v-15ihd3k
     * (open) on the root; styles.css keeps both variants' rules, only the
     * panel's opacity/blur (which lived in Framer's motion runtime) needed
     * a CSS override.
     * ------------------------------------------------------------------ */
    function initNav() {
        var root = document.querySelector('.framer-B0oM9');
        if (!root) return;

        var trigger = root.querySelector('.framer-1hjinbn-container');
        var triggerInner = root.querySelector('.framer-I8y7J');

        function isOpen() {
            return root.classList.contains('framer-v-15ihd3k');
        }

        function setOpen(open) {
            root.classList.toggle('framer-v-15ihd3k', open);
            root.classList.toggle('framer-v-y9wvyc', !open);
            if (triggerInner) {
                triggerInner.setAttribute('data-framer-name', open ? 'MENU OPEN' : 'MENU CLOSE');
            }
        }

        on(trigger, 'click', function (e) {
            e.stopPropagation();
            setOpen(!isOpen());
        });

        on(triggerInner, 'keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
                e.preventDefault();
                setOpen(!isOpen());
            }
        });

        // clicking the open nav pill (outside a link) dismisses it
        on(root, 'click', function (e) {
            if (!isOpen()) return;
            if (e.target.closest && e.target.closest('a')) return;
            if (trigger && trigger.contains(e.target)) return;
            setOpen(false);
        });

        on(document, 'click', function (e) {
            if (isOpen() && !root.contains(e.target)) setOpen(false);
        });

        on(document, 'keydown', function (e) {
            if (e.key === 'Escape' && isOpen()) setOpen(false);
        });

        all('.framer-xr5f8 a').forEach(function (link) {
            on(link, 'click', function () { setOpen(false); });
        });
    }

    /* ------------------------------------------------------------------
     * FAQ accordion — one panel open at a time, clicking an open panel
     * closes it (Framer's parent variant set had 7 "open one" states plus
     * one all-closed state).
     * ------------------------------------------------------------------ */
    function initFaq() {
        var items = all('.framer-RhaBI');
        if (!items.length) return;

        var openIcon = document.querySelector('.framer-RhaBI[data-framer-name="Open"] .framer-1qb25cy');
        var closedIcon = document.querySelector('.framer-RhaBI[data-framer-name="Closed"] .framer-1qb25cy');
        var iconOpen = openIcon ? openIcon.style.backgroundImage : '';
        var iconClosed = closedIcon ? closedIcon.style.backgroundImage : '';

        function apply(item, open) {
            item.classList.toggle('framer-v-pb4ldi', open);
            item.classList.toggle('framer-v-1vbs4me', !open);
            item.setAttribute('data-framer-name', open ? 'Open' : 'Closed');
            item.style.borderRadius = open ? '18px' : '45px';

            var head = item.querySelector('.framer-17f97cy');
            if (head) head.style.borderRadius = open ? '10px' : '61px';

            var answer = item.querySelector('.framer-130qjn5');
            if (answer) answer.style.display = open ? '' : 'none';

            var icon = item.querySelector('.framer-1qb25cy');
            if (icon && iconOpen && iconClosed) {
                icon.style.backgroundImage = open ? iconOpen : iconClosed;
            }
        }

        function activate(item) {
            var openIt = item.getAttribute('data-framer-name') !== 'Open';
            items.forEach(function (other) {
                apply(other, other === item && openIt);
            });
        }

        items.forEach(function (item) {
            on(item, 'click', function () { activate(item); });
            on(item, 'keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
                    e.preventDefault();
                    activate(item);
                }
            });
        });
    }

    /* ------------------------------------------------------------------
     * Work cards — the export left them at opacity 0 / translateY(50px)
     * (Framer's "appear" animation start frame).
     * ------------------------------------------------------------------ */
    /* ------------------------------------------------------------------
     * Videos — autoplay when visible, pause when scrolled away.
     * ------------------------------------------------------------------ */
    function initVideos() {
        var videos = all('video');
        if (!videos.length) return;

        if (!('IntersectionObserver' in window)) {
            videos.forEach(function (video) { video.autoplay = true; });
            return;
        }

        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                var video = entry.target;
                if (entry.isIntersecting) {
                    var attempt = video.play();
                    if (attempt && attempt.catch) attempt.catch(function () {});
                } else {
                    video.pause();
                }
            });
        }, { threshold: 0 });

        videos.forEach(function (video) { observer.observe(video); });
    }

    /* ------------------------------------------------------------------
     * Logo marquees — the SSR snapshot froze each track on a huge negative
     * translateX (and each item on a huge positive one). Reset both, clone
     * enough items to cover the viewport, then loop by exactly one period.
     * ------------------------------------------------------------------ */
    function initTickers() {
        var tracks = all('[data-framer-cursor="qmi5fz"] > ul');
        if (!tracks.length) return;

        function setup(track) {
            if (!track.dataset.tickerCount) {
                track.dataset.tickerCount = String(track.children.length);
            }
            var originalCount = parseInt(track.dataset.tickerCount, 10);

            while (track.children.length > originalCount) {
                track.removeChild(track.lastElementChild);
            }

            track.style.transform = 'none';
            track.style.animation = 'none';
            Array.prototype.forEach.call(track.children, function (item) {
                item.style.transform = 'none';
            });

            var gap = parseFloat(window.getComputedStyle(track).columnGap) || 0;
            var originals = Array.prototype.slice.call(track.children);
            var period = 0;
            originals.forEach(function (item) {
                period += item.getBoundingClientRect().width + gap;
            });
            if (!period) return;

            var viewport = (track.parentElement.getBoundingClientRect().width || window.innerWidth);
            var covered = period;
            var guard = 0;
            while (covered < viewport + period && guard < 60) {
                originals.forEach(function (item) {
                    var clone = item.cloneNode(true);
                    clone.setAttribute('aria-hidden', 'true');
                    track.appendChild(clone);
                });
                covered += period;
                guard++;
            }

            track.style.setProperty('--ticker-shift', (-period) + 'px');
            void track.offsetWidth;
            if (!reducedMotion) {
                // constant linear speed: 60px per second
                track.style.animation = 'ticker-scroll ' + (period / 60).toFixed(2) + 's linear infinite';
            }
        }

        function setupAll() {
            tracks.forEach(setup);
        }

        setupAll();
        window.addEventListener('load', setupAll);

        var resizeTimer;
        window.addEventListener('resize', function () {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(setupAll, 250);
        });
    }

    /* ------------------------------------------------------------------
     * In-page anchors — scroll below the fixed navbar, keep the URL tidy.
     * ------------------------------------------------------------------ */
    function initAnchors() {
        on(document, 'click', function (e) {
            var link = e.target.closest ? e.target.closest('a[href]') : null;
            if (!link) return;

            var url;
            try {
                url = new URL(link.getAttribute('href'), location.href);
            } catch (err) {
                return;
            }
            if (!url.hash || url.origin !== location.origin) return;

            var strip = function (path) { return path.replace(/index\.html$/, ''); };
            if (strip(url.pathname) !== strip(location.pathname)) return;

            var target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
            if (!target) return;

            e.preventDefault();
            var top = target.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop) - 100;
            window.scrollTo({
                top: Math.max(top, 0),
                behavior: reducedMotion ? 'auto' : 'smooth'
            });
            if (history.replaceState) {
                history.replaceState(null, '', url.hash);
            }
        });
    }

// Phone-breakpoint typography overrides harvested from the Framer runtime.
// Framer's JS rewrites --framer-* text props below 810px; replicated here in plain JS.
// ['t', tag, trimmedText, decl] matches all such elements; ['i', tag, styledIndex, decl] matches by index.
var MOBILE_TYPE = [
  ['i', "H1", 0, {"--framer-font-size":"46px","--framer-line-height":"52px"}],
  ['i', "H6", 0, {"--framer-font-size":"14px","--framer-line-height":"200%"}],
  ['t', "H2", "One designer, every touchpoint covered.", {"--framer-font-size":"34px"}],
  ['t', "P", "Design decisions built around conversion, onboarding, and retention, not just aesthetics.", {"--framer-font-size":"14px"}],
  ['t', "P", "You work directly with me, start to finish. No handoffs, no middlemen.", {"--framer-font-size":"14px"}],
  ['t', "H2", "Designs that solved real problems", {"--framer-font-size":"34px"}],
  ['t', "H2", "Shaped by real work, real clients, real results.", {"--framer-font-size":"34px"}],
  ['t', "P", "Web & Product Designer", {"--framer-font-size":"14px"}],
  ['t', "P", "Remote", {"--framer-font-size":"14px"}],
  ['t', "P", "2022 - Present", {"--framer-font-size":"14px"}],
  ['t', "P", "Helping startups and businesses across web, product, and motion design. Delivering work that attracts users, communicates value, and drives growth across industries.", {"--framer-line-height":"24px"}],
  ['t', "P", "Web Designer (Freelance)", {"--framer-font-size":"14px"}],
  ['t', "P", "Remote", {"--framer-font-size":"14px"}],
  ['t', "P", "Oct. 2025 - Present", {"--framer-font-size":"14px"}],
  ['t', "P", "Partnering on web design projects delivering refined, high-quality site designs that meet client expectations and uphold Kree8's standard of work.", {"--framer-line-height":"24px"}],
  ['t', "P", "UX/UI Designer (Part-time)", {"--framer-font-size":"14px"}],
  ['t', "P", "Remote", {"--framer-font-size":"14px"}],
  ['t', "P", "May 2025 - Oct. 2025", {"--framer-font-size":"14px"}],
  ['t', "P", "Designed and refined UI, web, and product experiences for real clients, contributing to retainer-based relationships that kept products sharp, consistent, and conversion-ready.", {"--framer-line-height":"24px"}],
  ['t', "P", "Web Designer (Part-time)", {"--framer-font-size":"14px"}],
  ['t', "P", "Remote", {"--framer-font-size":"14px"}],
  ['t', "P", "Nov. 2024 - Nov. 2025", {"--framer-font-size":"14px"}],
  ['t', "P", "Contributed to B2B and B2C client projects through sharp execution and close collaboration, delivering polished, dev-ready designs that kept retainer clients satisfied and projects on track.", {"--framer-line-height":"24px"}],
  ['t', "H4", "Quality designs, clear pricing", {"--framer-font-size":"34px"}],
  ['t', "H2", "Let's get to work", {"--framer-font-size":"34px"}],
  ['t', "P", "Frequently asked questions", {"--framer-font-size":"34px"}],
  ['t', "H4", "Design partner for high-growth startups", {"--framer-font-size":"34px"}]
];

    function initMobileType() {
        var mq = window.matchMedia('(max-width: 809.98px)');
        var recs = [];

        function styledProps(el) {
            var st = el.getAttribute('style');
            if (!st) return false;
            var parts = st.split(';');
            for (var i = 0; i < parts.length; i++) {
                var c = parts[i].indexOf(':');
                if (c > 0 && parts[i].slice(0, c).trim().indexOf('--') === 0) return true;
            }
            return false;
        }

        var idxMap = null;
        function indexStyled(el) {
            if (!idxMap) {
                idxMap = {};
                var counters = {};
                var all = document.querySelectorAll('#main *');
                for (var i = 0; i < all.length; i++) {
                    if (!styledProps(all[i])) continue;
                    var tag = all[i].tagName;
                    var n = counters[tag] || 0;
                    idxMap[tag + '#' + n] = all[i];
                    counters[tag] = n + 1;
                }
            }
            return idxMap[el.tagName + '#' + el.getAttribute('data-idx')];
        }

        MOBILE_TYPE.forEach(function (rule) {
            var mode = rule[0], tag = rule[1], sel = rule[2], decl = rule[3];
            var els = [];
            if (mode === 't') {
                els = Array.prototype.slice.call(document.querySelectorAll('#main ' + tag.toLowerCase())).filter(function (el) {
                    return (el.textContent || '').replace(/\s+/g, ' ').trim() === sel;
                });
            } else {
                var probe = { tagName: tag };
                probe.getAttribute = function () { return String(sel); };
                var found = indexStyled(probe);
                if (found) els = [found];
            }
            els.forEach(function (el) {
                var orig = {};
                Object.keys(decl).forEach(function (k) { orig[k] = el.style.getPropertyValue(k); });
                recs.push({ el: el, decl: decl, orig: orig });
            });
        });

        function apply() {
            recs.forEach(function (r) {
                Object.keys(r.decl).forEach(function (k) {
                    if (mq.matches) {
                        el_set(r.el, k, r.decl[k]);
                    } else if (r.orig[k]) {
                        el_set(r.el, k, r.orig[k]);
                    } else {
                        r.el.style.removeProperty(k);
                    }
                });
            });
        }

        function el_set(el, k, v) { el.style.setProperty(k, v); }

        apply();
        if (mq.addEventListener) mq.addEventListener('change', apply);
        else if (mq.addListener) mq.addListener(apply);
    }

    function init() {
        initNav();
        initFaq();
        // Tickers first: they duplicate the cards, so the video observers have
        // to be registered afterwards to cover the clones too.
        initTickers();
        initVideos();
        initAnchors();
        initMobileType();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
