/*
  SidebarToc.js - sidebar table of contents for Blog.html and Resources.html

  - Resources has a top #toc section. While it is on screen the sidebar stays
    hidden, and it slides in once #toc scrolls off. When #toc is not rendered
    (wide screens hide it with CSS) the sidebar is simply always visible.
  - The active link is the last target whose top edge has passed a line at 25%
    of the viewport height. Targets can be sections, divs or headings.
*/
(function () {
    'use strict';

    const sidebar = document.getElementById('toc-sidebar');
    if (!sidebar) return;

    // ---- 1. show / hide (Resources only) -------------------------------
    const topToc = document.getElementById('toc');
    if (topToc && 'IntersectionObserver' in window) {
        sidebar.classList.add('hide-until-scroll');
        new IntersectionObserver(
            ([entry]) => {
                // a display:none sentinel never intersects: treat it as "scrolled past"
                const rendered = topToc.getClientRects().length > 0;
                sidebar.classList.toggle('visible', !rendered || !entry.isIntersecting);
            },
            { threshold: 0 }
        ).observe(topToc);
    }

    // ---- 2. active link ------------------------------------------------
    const links = Array.from(sidebar.querySelectorAll('a[href^="#"]'));
    const items = links
        .map(a => ({ a, el: document.getElementById(a.getAttribute('href').slice(1)) }))
        .filter(item => item.el)
        .sort((x, y) => (x.el.compareDocumentPosition(y.el) & Node.DOCUMENT_POSITION_FOLLOWING) ? -1 : 1);

    if (items.length === 0) return;

    let activeItem = null;
    let ticking = false;

    function keepLinkInView(a) {
        // scroll only the sidebar, never the page
        const top = a.offsetTop;
        const bottom = top + a.offsetHeight;
        if (top < sidebar.scrollTop) sidebar.scrollTop = top - 8;
        else if (bottom > sidebar.scrollTop + sidebar.clientHeight) sidebar.scrollTop = bottom - sidebar.clientHeight + 8;
    }

    function update() {
        ticking = false;
        const line = window.innerHeight * 0.25;
        let found = null;
        for (const item of items) {
            if (item.el.getBoundingClientRect().top <= line) found = item;
            else break;
        }
        if (found === activeItem) return;
        activeItem = found;
        links.forEach(a => a.classList.remove('active'));
        if (found) {
            found.a.classList.add('active');
            keepLinkInView(found.a);
        }
    }

    function onScroll() {
        if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
})();
