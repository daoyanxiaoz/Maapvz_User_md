// The selected link travels to the reading position. Native navigation owns the URL.
(() => {
    "use strict";
    const doc = document.documentElement;
    const article = document.querySelector(".rp-doc");
    const bar = document.querySelector(".bar");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const root = new URL(".", document.currentScript.src);
    const ticket = "maapvz.page-link";
    const settle = "cubic-bezier(.2,.8,.24,1)";
    let transition;
    let layer;
    let viewport;
    let outgoing;
    const running = new Set();

    // Keep the text separate from the logo, current-page rule and captions.
    // This is also the exact box the browser lifts out of its outgoing snapshot.
    for (const a of document.querySelectorAll(".global a,.logo,.mobile-links a")) {
        if (!a.href.startsWith(root.href)) continue;
        const text = [...a.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.data.trim());
        if (!text) continue;
        const label = document.createElement(a.matches(".logo") ? "b" : "span");
        label.className = "link-label";
        text.replaceWith(label);
        label.append(text);
    }
    for (const label of document.querySelectorAll(".guide-links a > strong,.issues a > span")) {
        label.classList.add("link-label");
    }

    function animate(node, frames, duration, delay = 0, easing = settle) {
        const animation = node.animate(frames, {duration, delay, easing, fill:"backwards"});
        running.add(animation);
        animation.onfinish = animation.oncancel = () => running.delete(animation);
        return animation;
    }
    function clear() {
        transition?.skipTransition();
        transition = null;
        for (const animation of running) animation.cancel();
        running.clear();
        layer?.remove();
        layer = null;
    }
    // Measure the first line of ink, excluding icons, shortcut descriptions and the permalink.
    function measure(element) {
        const option = element.querySelector(".link-label");
        const parent = option || element.querySelector("strong,b") || element;
        const text = document.createTreeWalker(parent,NodeFilter.SHOW_TEXT,{
            acceptNode(node) {
                return node.data.trim() && !node.parentElement.closest(".rp-header-anchor,svg,small")
                    ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
            }
        }).nextNode();
        if (!text) return null;
        const range = document.createRange();
        if (parent.matches("b,strong")) range.selectNodeContents(parent);
        else range.selectNodeContents(text);
        const lines = range.getClientRects();
        const bounds = lines[0];
        if (!bounds?.width) return null;
        const type = getComputedStyle(text.parentElement);
        const info = {
            label:range.toString().trim(), x:bounds.left, y:bounds.top + bounds.height / 2,
            width:bounds.width, size:parseFloat(type.fontSize)
        };
        if (element.matches(".global a,.logo")) info.inBar = element.matches(".logo") ? "logo" : "global";
        if (element.matches(".mobile-links a")) info.fromMenu = true;
        // Sample the displayed frame, including a partly expanded hover mark.
        if (option && lines.length === 1) {
            const mark = getComputedStyle(parent,"::before");
            if (mark.content !== "none") {
                info.option = {
                    opacity:mark.opacity, transform:mark.transform, background:mark.backgroundColor,
                    color:type.color, weight:type.fontWeight
                };
            }
        }
        return info;
    }
    function destination(hash) {
        if (!hash || hash === "#top") return article.querySelector("h1");
        let el;
        try { el = document.getElementById(decodeURIComponent(hash.slice(1))); }
        catch { return null; }
        if (el?.matches(".platforms section")) return document.getElementById("快速开始");
        if (el?.matches("h1,h2,h3") && article.contains(el)) return el;
        return null;
    }

    // One quadratic arc drives both the text and the short ink stroke that follows it.
    function trace(from, to, duration) {
        const dx = to.x - from.x, dy = to.y - from.y;
        const length = Math.hypot(dx,dy);
        const bend = Math.min(105, length * .23);
        const turn = dx > 0 ? -1 : 1;
        // Leave the top bar vertically, clearing the neighbouring links before
        // turning towards the title. Grid links keep their shorter diagonal arc.
        const cx = from.inBar ? from.x : (from.x + to.x) / 2 - turn * bend * dy / length;
        const cy = from.inBar ? to.y : Math.max(bar.offsetHeight + 16, (from.y + to.y) / 2 - bend * Math.abs(dx) / length);
        const trail = document.createElementNS("http://www.w3.org/2000/svg","svg");
        const path = document.createElementNS(trail.namespaceURI,"path");
        path.setAttribute("d","M" + from.x + " " + from.y + " Q" + cx + " " + cy + " " + to.x + " " + to.y);
        path.setAttribute("pathLength","1");
        trail.append(path);
        layer.append(trail);
        const word = document.createElement("span");
        word.className = "moving-word";
        if (from.inBar === "logo") word.classList.add("brand-word");
        word.textContent = from.label;
        word.style.fontSize = to.size + "px";
        if (from.option) {
            word.classList.add("from-option");
            word.style.setProperty("--mark-opacity",from.option.opacity);
            word.style.setProperty("--mark-transform",from.option.transform);
            word.style.setProperty("--mark-color",from.option.background);
        }
        layer.append(word);
        const width = word.offsetWidth;
        const ratio = from.size / to.size;
        const arcLength = path.getTotalLength();
        const ink = [];
        const frames = Array.from({length:25},(_,i) => {
            const t = i / 24;
            const point = path.getPointAtLength(t * arcLength);
            const lift = Math.sin(Math.PI*t);
            const growth = from.inBar ? t*t*(3-2*t) : t;
            const scale = ratio + (1-ratio)*growth + .09*lift;
            const x = Math.max(8,Math.min(point.x,innerWidth - width * scale - 8));
            const y = point.y;
            // The leading tip stays on the word. The tail tapers as it settles.
            const tail = Math.min(.29,146/length) * lift;
            ink.push({strokeDasharray:tail + " 2",strokeDashoffset:tail-t,opacity:.74*lift});
            return {transform:"translate(" + x + "px," + y + "px) scale(" + scale + ") translateY(-50%)"};
        });
        const arc = "cubic-bezier(.45,.03,.16,1)";
        animate(word,frames,duration,0,arc);
        if (from.option) {
            animate(word,[{color:from.option.color,fontWeight:from.option.weight},
                {color:"#105c39",fontWeight:700}],120);
        }
        animate(word,[
            {opacity:from.option ? 1 : 0}, {opacity:1,offset:.1}, {opacity:1,offset:.82}, {opacity:0}
        ],duration,0,"linear");
        animate(path,ink,duration,0,arc);
    }

    function arrive(source, heading, samePage = false) {
        if (!heading || reduced.matches || !Element.prototype.animate) return;
        doc.classList.add("navigated");
        const title = heading.querySelector(".manual-title");
        const to = measure(title && title.textContent === source?.label ? title : heading);
        const edge = bar.getBoundingClientRect().bottom;
        if (!to || to.y < edge || to.y > innerHeight) return;
        const distance = source ? Math.hypot(to.x-source.x,to.y-source.y) : 0;
        const travel = distance > (source?.fromMenu ? 8 : 55) && source.label.length <= 19 &&
            source.width * to.size / source.size < innerWidth - 20 &&
            source.y > 0 && source.y < innerHeight && source.width < innerWidth * .8;
        const duration = travel ? Math.round(Math.min(458,295 + distance*.18)) : 210;
        const delay = travel ? duration - 83 : 52;
        viewport = {width:innerWidth,height:innerHeight};
        layer = document.createElement("div");
        layer.className = "reading-motion";
        layer.setAttribute("aria-hidden","true");
        document.body.append(layer);
        if (travel) {
            if (source.inBar) {
                // The sticky header normally sits above page motion. Let its label
                // pass over the edge, then restore the stationary navigation text.
                layer.classList.add("from-bar");
                const label = [...bar.querySelectorAll(".link-label")].find(el => el.textContent === source.label);
                if (label) animate(label,[{opacity:0},{opacity:1}],160,Math.round(duration*.31));
            }
            trace(source,to,duration);
        }
        // Once the link docks, its accent stretches below the actual heading and tapers off.
        const rule = document.createElement("i");
        rule.className = "reading-rule";
        Object.assign(rule.style, {
            width:Math.min(to.width,innerWidth-to.x-12) + "px",
            left:to.x + "px",
            top:to.y + to.size * .55 + "px"
        });
        layer.append(rule);
        const line = animate(rule,[
            {clipPath:"inset(0 100% 0 0)",opacity:0},
            {clipPath:"inset(0 0 0 0)",opacity:1,offset:.42},
            {clipPath:"inset(0 0 0 0)",opacity:1,offset:.62},
            {clipPath:"inset(0 0 0 100%)",opacity:0}
        ],innerWidth <= 560 ? 300 : 425,delay,"cubic-bezier(.42,0,.33,1)");
        const localLayer = layer;
        line.addEventListener("finish",() => {
            localLayer.remove();
            if (layer === localLayer) layer = null;
        },{once:true});
        animate(heading,[{opacity:0},{opacity:1}],travel ? 104 : 190,delay,"ease-out");

        // Only animate blocks in the viewport. Never move the target or change its layout.
        const anchor = heading.closest(".manual-head") || heading;
        const children = [...article.children].filter(el => {
            if (el.contains(anchor)) return false;
            const r = el.getBoundingClientRect();
            return r.bottom > edge && r.top < innerHeight && r.height;
        });
        if (anchor !== heading) children.unshift(anchor.querySelector(".actions"));
        const crumb = document.querySelector(".crumb");
        if (crumb && crumb.getBoundingClientRect().bottom > edge) children.unshift(crumb);
        children.forEach((item,i) => {
            const inset = samePage ? 12 : 19;
            animate(item,[
                {opacity:0,transform:"translateY(" + inset + "px)"},
                {opacity:1,transform:"translateY(0)"}
            ],325,Math.round(duration * .44) + Math.min(i,5)*28);
        });
    }

    // The handoff lives in this tab only and is consumed by the exact destination.
    // Missing storage, old browsers and history navigation use the normal document.
    function saveSource(a,source) {
        try {
            sessionStorage.setItem(ticket,JSON.stringify({source,url:a.href,time:Date.now()}));
            return true;
        } catch { return false; }
    }
    function readSource() {
        try {
            const entry = JSON.parse(sessionStorage.getItem(ticket));
            sessionStorage.removeItem(ticket);
            if (entry && entry.url === location.href && Date.now()-entry.time < 6000) return entry.source;
        } catch { /* File URLs and private windows may have no storage. */ }
    }
    function reveal(event) {
        outgoing?.classList.remove("picking");
        outgoing = null;
        const source = readSource();
        if (reduced.matches || !source) return;
        clear();
        transition = event.viewTransition;
        doc.classList.remove("within-page");
        const heading = destination(location.hash);
        if (heading && location.hash && location.hash !== "#top") {
            heading.scrollIntoView({block:"start",behavior:"instant"});
        }
        arrive(source,heading);
    }
    // Cold loads may deliver pagereveal before the browser's fragment scroll.
    // Whichever event arrives first consumes the single-use navigation record.
    window.addEventListener("pagereveal",reveal);
    window.addEventListener("pageshow",reveal);
    // The pointer can be released mid-hover. Re-sample just before the old
    // document is captured, separating the label from the fading grid.
    window.addEventListener("pageswap",event => {
        if (!outgoing || !event.viewTransition || event.activation?.entry?.url !== outgoing.href) return;
        const source = measure(outgoing);
        if (source?.option && saveSource(outgoing,source)) outgoing.classList.add("picking");
    });
    window.addEventListener("pagehide",() => {
        // Leave the browser's outgoing snapshot intact.
        transition = null;
        clear();
    });
    reduced.addEventListener("change",clear);
    // Mobile browsers may dispatch an initial resize after pageshow without
    // changing the viewport. Only invalidate the arc if its coordinates moved.
    window.addEventListener("resize",() => {
        if (layer && (viewport.width !== innerWidth || viewport.height !== innerHeight)) clear();
    });
    for (const action of ["wheel","touchmove","pointerdown"]) {
        window.addEventListener(action,clear,{passive:true});
    }

    // Read the link before a menu or search dialog closes. Only handle an ordinary
    // activation after the control's own click handlers have had a chance to run.
    const clicks = new WeakMap();
    document.addEventListener("click",e => {
        const a = e.target.closest("a[href]");
        if (reduced.matches || !a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey ||
            a.target || a.hasAttribute("download") || a.closest(".platform-links") ||
            !a.href.startsWith(root.href)) return;
        const source = measure(a);
        if (source) clicks.set(e,{a,source});
    },true);
    document.addEventListener("click",e => {
        const click = clicks.get(e);
        if (!click || e.defaultPrevented) return;
        const {a,source} = click;
        if (a.pathname !== location.pathname || a.search !== location.search || !a.hash) {
            outgoing = source.option ? a : null;
            saveSource(a,source);
            return;
        }
        const heading = destination(a.hash);
        const toTop = a.hash === "#top";
        if (!heading || (!toTop && heading.id !== decodeURIComponent(a.hash.slice(1)))) return;
        clear();
        if (!document.startViewTransition) {
            requestAnimationFrame(() => arrive(source,heading,true));
            return;
        }
        e.preventDefault();
        doc.classList.add("within-page");
        if (source.option) a.classList.add("picking");
        transition = document.startViewTransition(() => {
            const start = source.option ? measure(a) || source : source;
            a.classList.remove("picking");
            if (location.hash !== a.hash) location.hash = a.hash;
            if (toTop) window.scrollTo({top:0,behavior:"instant"});
            else heading.scrollIntoView({block:"start",behavior:"instant"});
            arrive(start,heading,true);
        });
    });
})();
