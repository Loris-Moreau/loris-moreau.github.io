/*
    Showcase carousels.
    Each .showcase-carousel gets its own state, so several can live on one page.

    - arrows, dots, keyboard (left/right) and swipe navigation
    - autoplay is on; it pauses while the pointer or keyboard focus is inside
      the carousel, while it is off screen, and while the tab is hidden
    - slides that contain a <video> only play while they are the visible slide
*/
(function () {
    'use strict';

    const AUTOPLAY_MS = 4500;

    function initCarousel(carousel) {
        const track = carousel.querySelector('.carousel-track');
        const slides = Array.from(carousel.querySelectorAll('.carousel-slide'));
        const prevBtn = carousel.querySelector('.carousel-button.prev');
        const nextBtn = carousel.querySelector('.carousel-button.next');
        const dotsContainer = carousel.querySelector('.carousel-dots');

        if (!track || slides.length === 0) return; // malformed markup

        const multiple = slides.length > 1;
        const videos = slides.map(s => s.querySelector('video'));
        let current = 0;
        let hovered = false;
        let focused = false;
        let onScreen = !('IntersectionObserver' in window); // assume visible without the API
        let timer = null;

        if (!multiple) {
            [prevBtn, nextBtn, dotsContainer].forEach(el => { if (el) el.hidden = true; });
        }

        let dots = [];
        if (dotsContainer && multiple) {
            dotsContainer.textContent = '';
            slides.forEach((_, i) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.setAttribute('aria-label', `Go to slide ${i + 1}`);
                btn.dataset.index = String(i);
                dotsContainer.appendChild(btn);
            });
            dots = Array.from(dotsContainer.querySelectorAll('button'));
        }

        // Only the visible slide's video plays, and only while the carousel is on screen
        function syncVideos() {
            const play = onScreen && !document.hidden;
            videos.forEach((v, i) => {
                if (!v) return;
                if (play && i === current) {
                    if (v.paused) {
                        const p = v.play();
                        if (p && p.catch) p.catch(() => {});
                    }
                } else if (!v.paused) {
                    v.pause();
                }
            });
        }

        function goTo(index, withTransition = true) {
            current = (index + slides.length) % slides.length;
            track.style.transition = withTransition ? '' : 'none';
            track.style.transform = `translateX(${-current * 100}%)`;
            slides.forEach((s, i) => s.setAttribute('aria-hidden', i === current ? 'false' : 'true'));
            dots.forEach((d, i) => d.setAttribute('aria-pressed', i === current ? 'true' : 'false'));
            syncVideos();
        }

        function syncAutoplay() {
            const shouldRun = multiple && !hovered && !focused && onScreen && !document.hidden;
            if (shouldRun && !timer) {
                timer = setInterval(() => goTo(current + 1), AUTOPLAY_MS);
            } else if (!shouldRun && timer) {
                clearInterval(timer);
                timer = null;
            }
            track.setAttribute('aria-live', timer ? 'off' : 'polite');
            syncVideos();
        }

        if (prevBtn) prevBtn.addEventListener('click', () => goTo(current - 1));
        if (nextBtn) nextBtn.addEventListener('click', () => goTo(current + 1));
        dots.forEach(dot => dot.addEventListener('click', e => goTo(Number(e.currentTarget.dataset.index))));

        carousel.tabIndex = 0;
        carousel.addEventListener('keydown', e => {
            if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(current - 1); }
            else if (e.key === 'ArrowRight') { e.preventDefault(); goTo(current + 1); }
        });

        carousel.addEventListener('mouseenter', () => { hovered = true; syncAutoplay(); });
        carousel.addEventListener('mouseleave', () => { hovered = false; syncAutoplay(); });
        carousel.addEventListener('focusin', () => { focused = true; syncAutoplay(); });
        carousel.addEventListener('focusout', e => {
            // still inside the carousel (moving between its buttons)? keep it paused
            focused = carousel.contains(e.relatedTarget);
            syncAutoplay();
        });
        document.addEventListener('visibilitychange', syncAutoplay);

        if ('IntersectionObserver' in window) {
            new IntersectionObserver(entries => {
                onScreen = entries[entries.length - 1].isIntersecting;
                syncAutoplay();
            }, { threshold: 0.25 }).observe(carousel);
        }

        // ---- swipe (horizontal only; vertical gestures scroll the page) ----
        let startX = 0, startY = 0, axis = null, swiping = false;

        track.addEventListener('touchstart', e => {
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
            axis = null;
            swiping = true;
            track.style.transition = 'none';
        }, { passive: true });

        track.addEventListener('touchmove', e => {
            if (!swiping) return;
            const dx = e.touches[0].clientX - startX;
            const dy = e.touches[0].clientY - startY;
            if (axis === null && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
                axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
            }
            if (axis !== 'x') return;
            const pct = (-current * carousel.offsetWidth + dx) / carousel.offsetWidth * 100;
            track.style.transform = `translateX(${pct}%)`;
        }, { passive: true });

        function endSwipe(e) {
            if (!swiping) return;
            swiping = false;
            const touch = e.changedTouches && e.changedTouches[0];
            const dx = touch ? touch.clientX - startX : 0;
            const threshold = Math.max(20, carousel.offsetWidth * 0.12);
            if (axis === 'x' && dx < -threshold) goTo(current + 1);
            else if (axis === 'x' && dx > threshold) goTo(current - 1);
            else goTo(current); // snap back
        }
        track.addEventListener('touchend', endSwipe);
        track.addEventListener('touchcancel', endSwipe);

        goTo(0, false);
        syncAutoplay();
    }

    document.querySelectorAll('.showcase-carousel').forEach(initCarousel);
})();
