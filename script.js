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
     * Framer swapped .cn-v-y9wvyc (closed) with .cn-v-15ihd3k
     * (open) on the root; styles.css keeps both variants' rules, only the
     * panel's opacity/blur (which lived in Framer's motion runtime) needed
     * a CSS override.
     * ------------------------------------------------------------------ */
    function initNav() {
        var root = document.querySelector('.cn-B0oM9');
        if (!root) return;

        var trigger = root.querySelector('.cn-1hjinbn-container');
        var triggerInner = root.querySelector('.cn-I8y7J');

        function isOpen() {
            return root.classList.contains('cn-v-15ihd3k');
        }

        function setOpen(open) {
            root.classList.toggle('cn-v-15ihd3k', open);
            root.classList.toggle('cn-v-y9wvyc', !open);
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

        all('.cn-xr5f8 a').forEach(function (link) {
            on(link, 'click', function () { setOpen(false); });
        });
    }

    /* ------------------------------------------------------------------
     * FAQ accordion — one panel open at a time, clicking an open panel
     * closes it (Framer's parent variant set had 7 "open one" states plus
     * one all-closed state).
     * ------------------------------------------------------------------ */
    function initFaq() {
        var items = all('.cn-RhaBI');
        if (!items.length) return;

        var openIcon = document.querySelector('.cn-RhaBI[data-framer-name="Open"] .cn-1qb25cy');
        var closedIcon = document.querySelector('.cn-RhaBI[data-framer-name="Closed"] .cn-1qb25cy');
        var iconOpen = openIcon ? openIcon.style.backgroundImage : '';
        var iconClosed = closedIcon ? closedIcon.style.backgroundImage : '';

        function apply(item, open) {
            item.classList.toggle('cn-v-pb4ldi', open);
            item.classList.toggle('cn-v-1vbs4me', !open);
            item.setAttribute('data-framer-name', open ? 'Open' : 'Closed');
            item.style.borderRadius = open ? '18px' : '45px';

            var head = item.querySelector('.cn-17f97cy');
            if (head) head.style.borderRadius = open ? '10px' : '61px';

            var answer = item.querySelector('.cn-130qjn5');
            if (answer) answer.style.display = open ? '' : 'none';

            var icon = item.querySelector('.cn-1qb25cy');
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

    /* ------------------------------------------------------------------
     * Book description popovers — each .book-card can carry a hidden
     * .book-tooltip with its full description. Rather than absolutely
     * positioning the tooltip relative to the card (which made it cover
     * neighboring cards in the grid), each tooltip is reparented to
     * <body> once, then shown as position:fixed and placed in open
     * space near the hovered card — below it by default, flipped above
     * if there's no room, nudged sideways to stay on-screen. A dashed
     * SVG line is drawn connecting the card to the tooltip.
     * ------------------------------------------------------------------ */
    function initBookTooltips() {
        var pairs = [];
        all('.book-card').forEach(function (card) {
            var tooltip = card.querySelector('.book-tooltip');
            if (!tooltip) return;
            tooltip.parentNode.removeChild(tooltip);
            document.body.appendChild(tooltip);
            pairs.push({ card: card, tooltip: tooltip });
        });
        if (!pairs.length) return;

        var svgNS = 'http://www.w3.org/2000/svg';
        var svg = document.createElementNS(svgNS, 'svg');
        svg.setAttribute('class', 'book-tooltip-connector');
        var defs = document.createElementNS(svgNS, 'defs');
        var marker = document.createElementNS(svgNS, 'marker');
        marker.setAttribute('id', 'book-tooltip-arrow');
        marker.setAttribute('viewBox', '0 0 10 10');
        marker.setAttribute('refX', '8');
        marker.setAttribute('refY', '5');
        marker.setAttribute('markerWidth', '7');
        marker.setAttribute('markerHeight', '7');
        marker.setAttribute('orient', 'auto');
        var arrowPath = document.createElementNS(svgNS, 'path');
        arrowPath.setAttribute('d', 'M0,0 L10,5 L0,10 z');
        arrowPath.setAttribute('fill', 'rgba(0, 44, 82, 0.4)');
        marker.appendChild(arrowPath);
        defs.appendChild(marker);
        svg.appendChild(defs);
        var path = document.createElementNS(svgNS, 'path');
        path.setAttribute('class', 'book-tooltip-line');
        path.setAttribute('fill', 'none');
        path.setAttribute('marker-end', 'url(#book-tooltip-arrow)');
        svg.appendChild(path);
        document.body.appendChild(svg);

        var active = null;
        var hideTimer = null;

        function place(pair) {
            var card = pair.card;
            var tooltip = pair.tooltip;
            var margin = 16;
            var sideGap = 28;
            var cardRect = card.getBoundingClientRect();

            tooltip.style.maxHeight = '';
            tooltip.classList.add('is-open');

            var naturalMax = Math.min(420, window.innerHeight - margin * 2);
            tooltip.style.maxHeight = naturalMax + 'px';

            var tw = tooltip.offsetWidth;
            var th = tooltip.offsetHeight;

            // Anchor consistently near the right edge of the viewport — like a
            // wireframe annotation docked to the margin — rather than directly
            // above/below the card. The connector line's length and angle then
            // vary naturally with how far the hovered card sits from that edge:
            // short and near-flat for a card already on the right, long and
            // diagonal for one in the middle or on the left.
            var preferredLeft = window.innerWidth - tw - margin;
            var minLeft = cardRect.right + sideGap;
            var left = Math.max(preferredLeft, minLeft);
            if (left + tw > window.innerWidth - margin) {
                left = window.innerWidth - tw - margin;
            }

            var top = cardRect.top + cardRect.height / 2 - th / 2;
            top = Math.max(margin, Math.min(top, window.innerHeight - th - margin));

            tooltip.style.left = left + 'px';
            tooltip.style.top = top + 'px';

            // Curved connector (cubic Bezier) rather than a straight line, so it
            // reads like a wireframe/flow-diagram annotation. The control points
            // pull outward horizontally from each end, which naturally produces
            // a near-straight line when the card and tooltip are level and a
            // pronounced S-curve when one sits well above or below the other.
            var x1 = cardRect.right;
            var y1 = cardRect.top + cardRect.height / 2;
            var x2 = left;
            var y2 = top + th / 2;
            var pull = Math.max(50, Math.min(140, (x2 - x1) * 0.55));
            var c1x = x1 + pull;
            var c1y = y1;
            var c2x = x2 - pull;
            var c2y = y2;
            path.setAttribute('d', 'M' + x1 + ',' + y1 + ' C' + c1x + ',' + c1y + ' ' + c2x + ',' + c2y + ' ' + x2 + ',' + y2);
        }

        function show(pair) {
            clearTimeout(hideTimer);
            if (active && active !== pair) hide(true);
            active = pair;
            place(pair);
            svg.classList.add('is-open');
        }

        function hide(immediate) {
            if (!active) return;
            active.tooltip.classList.remove('is-open');
            svg.classList.remove('is-open');
            active = null;
        }

        // The tooltip lives outside the card in the DOM (reparented to <body>
        // so it can be positioned anywhere on screen), so moving the mouse off
        // the card onto the tooltip itself still counts as a "leave" on the
        // card. Listen on both and only hide once the pointer has left both,
        // so hovering into the tooltip lets you scroll its content instead of
        // it vanishing underneath the cursor.
        pairs.forEach(function (pair) {
            on(pair.card, 'mouseenter', function () { show(pair); });
            on(pair.card, 'mouseleave', function () {
                hideTimer = setTimeout(hide, 150);
            });
            on(pair.tooltip, 'mouseenter', function () { clearTimeout(hideTimer); });
            on(pair.tooltip, 'mouseleave', function () {
                hideTimer = setTimeout(hide, 150);
            });
            on(pair.card, 'focus', function () { show(pair); });
            on(pair.card, 'blur', function () {
                hideTimer = setTimeout(hide, 150);
            });
        });

        on(window, 'scroll', function () { if (active) hide(); }, { passive: true, capture: true });
        on(window, 'resize', function () { if (active) hide(); });
    }

    /* ------------------------------------------------------------------
     * Floating "chat with me" widget — opens a small contact form and
     * submits it via fetch() to FormSubmit's AJAX endpoint, so the
     * visitor's message reaches the owner's inbox without leaving the
     * page or triggering a redirect.
     * ------------------------------------------------------------------ */
    function initChatWidget() {
        var fab = document.getElementById('chat-fab');
        var panel = document.getElementById('chat-panel');
        var closeBtn = document.getElementById('chat-panel-close');
        var form = document.getElementById('chat-form');
        var status = document.getElementById('chat-status');
        var iconOpen = document.getElementById('chat-fab-icon-open');
        var iconClose = document.getElementById('chat-fab-icon-close');
        var greeting = document.getElementById('chat-greeting');
        var greetingClose = document.getElementById('chat-greeting-close');
        if (!fab || !panel || !form) return;

        var submitBtn = form.querySelector('.chat-send-btn');
        var submitLabel = submitBtn ? submitBtn.querySelector('span') : null;

        // Nudges on every fresh page load/reload (not remembered across visits —
        // a one-time-ever greeting felt like it had "stopped working" once
        // dismissed) and re-shows after a stretch of inactivity if the chat is
        // closed and the bubble was dismissed, rather than only ever once.
        var greetingTimer = null;
        function scheduleGreeting(delay) {
            if (!greeting || reducedMotion) return;
            clearTimeout(greetingTimer);
            greetingTimer = setTimeout(function () {
                if (!panel.classList.contains('is-open')) greeting.classList.add('is-open');
            }, delay);
        }

        function dismissGreeting(repeat) {
            if (!greeting) return;
            greeting.classList.remove('is-open');
            if (repeat) scheduleGreeting(45000);
        }

        function setOpen(open) {
            panel.classList.toggle('is-open', open);
            panel.setAttribute('aria-hidden', open ? 'false' : 'true');
            fab.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (iconOpen) iconOpen.style.display = open ? 'none' : '';
            if (iconClose) iconClose.style.display = open ? '' : 'none';
            if (open) {
                clearTimeout(greetingTimer);
                dismissGreeting();
                var firstField = form.querySelector('input, textarea');
                if (firstField) firstField.focus();
            } else {
                scheduleGreeting(45000);
            }
        }

        on(fab, 'click', function () {
            setOpen(!panel.classList.contains('is-open'));
        });
        on(closeBtn, 'click', function () { setOpen(false); });
        on(document, 'keydown', function (e) {
            if (e.key === 'Escape' && panel.classList.contains('is-open')) setOpen(false);
        });
        on(document, 'click', function (e) {
            if (!panel.classList.contains('is-open')) return;
            if (panel.contains(e.target) || fab.contains(e.target)) return;
            setOpen(false);
        });

        scheduleGreeting(3000);
        on(greetingClose, 'click', function (e) {
            e.stopPropagation();
            dismissGreeting(true);
        });

        on(form, 'submit', function (e) {
            e.preventDefault();
            if (submitBtn) submitBtn.disabled = true;
            if (submitLabel) submitLabel.textContent = 'Sending…';
            status.textContent = '';
            status.className = 'chat-status';

            var endpoint = 'https://formsubmit.co/ajax/' + form.action.split('/').pop();
            fetch(endpoint, {
                method: 'POST',
                headers: { 'Accept': 'application/json' },
                body: new FormData(form)
            })
                .then(function (res) {
                    if (!res.ok) throw new Error('Request failed');
                    return res.json();
                })
                .then(function () {
                    form.reset();
                    form.style.display = 'none';
                    status.textContent = "Thanks — your message is on its way. I'll get back to you soon.";
                    status.className = 'chat-status is-success';
                })
                .catch(function () {
                    status.textContent = 'Something went wrong sending that. Try again, or email me directly at chukwudinwafor34@gmail.com.';
                    status.className = 'chat-status is-error';
                    if (submitBtn) submitBtn.disabled = false;
                    if (submitLabel) submitLabel.textContent = 'Send message';
                });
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
        initBookTooltips();
        initChatWidget();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
