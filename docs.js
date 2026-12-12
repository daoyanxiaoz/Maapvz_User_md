(() => {
    "use strict";
    const article = document.querySelector(".rp-doc");
    const root = new URL(".", document.currentScript.src);
    const toc = document.querySelector(".toc");
    const menu = document.querySelector(".menu");
    const current = document.body.dataset.page;
    const pages = {
        "index.html": "用户手册",
        "无尽/作业集使用教程.html": "使用作业集",
        "无尽/作业集.html": "编辑作业集",
        "无尽/卡面收集教程.html": "卡面收集",
        "常见问题/常见问题.html": "常见问题"
    };
    const headings = "h2[id],h3[id]";
    const title = node => node.textContent.replace(/^#?\s*([0-9]+\.\s*)?/, "").trim();
    const link = (href, label) => {
        const a = document.createElement("a");
        a.href = href;
        a.textContent = label;
        return a;
    };
    const sections = [...article.querySelectorAll(headings)];
    const entries = sections.map(heading => {
        const label = title(heading);
        const permalink = link("#" + heading.id, "#");
        permalink.className = "rp-header-anchor";
        permalink.setAttribute("aria-label", "跳转到" + label);
        heading.prepend(permalink);
        const item = link("#" + heading.id, label.replace(/（beta）$/i, ""));
        item.className = "level" + heading.tagName.slice(1);
        return item;
    });
    toc.querySelector(".chapters").replaceChildren(...entries);

    const setOpen = open => {
        toc.classList.toggle("open", open);
        menu.setAttribute("aria-expanded", String(open));
        menu.querySelector("span").textContent = open ? "收起" : "目录";
    };
    menu.addEventListener("click", () => {
        setOpen(!toc.classList.contains("open"));
        if (toc.classList.contains("open")) {
            const selected = toc.querySelector('[aria-current="location"]');
            toc.scrollTop = selected && selected.offsetTop > toc.clientHeight - 70
                ? selected.offsetTop - toc.clientHeight / 3 : 0;
        }
    });
    toc.addEventListener("click", e => { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", e => {
        if (e.key === "Escape" && toc.classList.contains("open")) {
            setOpen(false);
            menu.focus();
        }
    });
    let active = -1;
    function highlight() {
        const threshold = document.querySelector(".bar").offsetHeight + 42;
        let index = 0;
        for (let i = 0; i < sections.length; i++) {
            if (sections[i].getBoundingClientRect().top > threshold) break;
            index = i;
        }
        if (window.innerHeight + scrollY >= document.documentElement.scrollHeight - 1) index = entries.length - 1;
        if (index === active) return;
        entries[active]?.removeAttribute("aria-current");
        active = index;
        const a = entries[index];
        a.setAttribute("aria-current", "location");
        if (toc.clientHeight && !toc.classList.contains("open")) {
            const offset = a.offsetTop - toc.scrollTop;
            if (offset < 0 || offset > toc.clientHeight - a.offsetHeight) {
                toc.scrollTop = a.offsetTop - toc.clientHeight / 3;
            }
        }
    }
    window.addEventListener("scroll", highlight, {passive:true});
    window.addEventListener("resize", () => {
        if (window.matchMedia("(min-width:921px)").matches) setOpen(false);
        highlight();
    });

    // Keep both setup paths readable without JavaScript and addressable by URL.
    const tabs = [...article.querySelectorAll(".platform-links a")];
    function choose(tab) {
        for (const a of tabs) {
            const panel = document.getElementById(decodeURIComponent(a.hash.slice(1)));
            panel.hidden = a !== tab;
            if (a === tab) a.setAttribute("aria-current","true");
            else a.removeAttribute("aria-current");
        }
    }
    function followHash() {
        const tab = tabs.find(a => a.hash === location.hash);
        if (!tab) return;
        choose(tab);
        document.querySelector(".platforms").scrollIntoView();
    }
    if (tabs.length) {
        choose(tabs[0]);
        followHash();
        window.addEventListener("hashchange",followHash);
        tabs.forEach(tab => tab.addEventListener("click",e => {
            if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            choose(tab);
            history.replaceState(null, "", tab.hash);
        }));
    }

    const zoom = document.querySelector(".preview");
    const photo = zoom.querySelector("img");
    for (const img of article.querySelectorAll("img")) {
        if (img.closest("a")) continue;
        img.tabIndex = 0;
        img.setAttribute("role","button");
        img.setAttribute("aria-label","放大查看 " + img.alt);
        const show = () => {
            photo.src = img.src;
            photo.alt = img.alt;
            zoom.showModal();
        };
        img.addEventListener("click", show);
        img.addEventListener("keydown", e => {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(); }
        });
    }
    const original = zoom.querySelector(".original");
    const area = zoom.querySelector(".preview-area");
    function displayFullSize(full) {
        zoom.classList.toggle("full-size",full);
        original.textContent = full ? "适应屏幕" : "查看原图";
        original.setAttribute("aria-pressed",String(full));
        area.scrollTo(0,0);
    }
    zoom.addEventListener("click", e => {
        if (e.target === zoom || e.target.closest(".dismiss")) zoom.close();
        else if (e.target === original || e.target === photo) displayFullSize(!zoom.classList.contains("full-size"));
    });
    zoom.addEventListener("close", () => {
        displayFullSize(false);
        photo.removeAttribute("src");
    });

    // Search reads only our static guides. Direct file opens keep local text search.
    const search = document.querySelector(".search");
    const box = search.querySelector("input");
    const results = search.querySelector(".results");
    const index = new Map();
    const fold = s => s.toLowerCase().replace(/\s+/g,"");
    function addPage(path, doc) {
        const items = [];
        let item;
        for (const el of doc.children) {
            if (el.matches(headings)) {
                item = {id:el.id, label:title(el), text:""};
                items.push(item);
            } else if (el.matches(".platforms")) {
                for (const tab of el.querySelectorAll(".platform-links a")) {
                    const id = decodeURIComponent(tab.hash.slice(1));
                    const panel = el.querySelector("section[id='" + id + "']");
                    if (panel) items.push({id, label:"快速开始 · " + title(tab), text:fold(panel.textContent)});
                }
            } else if (item) {
                item.text += fold(el.textContent);
            }
        }
        index.set(path, items);
    }
    addPage(current,article);
    let pending;
    const fileMode = location.protocol === "file:";
    function loadPages() {
        return Promise.all(Object.keys(pages).filter(path => path !== current).map(async path => {
            try {
                const response = await fetch(new URL(path,root));
                if (!response.ok) return;
                const template = document.createElement("template");
                template.innerHTML = await response.text();
                const body = template.content.querySelector(".rp-doc");
                if (body) addPage(path,body);
            } catch { /* Current page stays searchable while offline. */ }
        }));
    }
    function render() {
        const terms = box.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
        const matches = [];
        for (const [path, name] of Object.entries(pages)) {
            if (!terms.length || terms.every(t => fold(name).includes(t))) matches.push({path, label:name, score:4});
            if (!terms.length) continue;
            for (const it of index.get(path) || []) {
                const primary = fold(it.label + it.id);
                if (!terms.every(t => (primary + it.text).includes(t))) continue;
                const exact = [fold(it.label),fold(it.id)].includes(terms.join(""));
                const score = exact ? 4 : terms.every(t => primary.includes(t)) ? 3 : path === current ? 2 : 1;
                matches.push({path, ...it, score});
            }
        }
        const nodes = matches.sort((a,b) => b.score - a.score).map(it => {
            const hash = it.id ? "#" + it.id : "";
            const href = it.path === current ? hash || "#top" : new URL(it.path,root).href + hash;
            const a = link(href,it.label);
            if (it.id) {
                const small = document.createElement("small");
                small.textContent = pages[it.path];
                a.append(small);
            }
            return a;
        });
        results.replaceChildren(...nodes);
        if (!nodes.length || (terms.length && index.size < Object.keys(pages).length)) {
            const note = document.createElement("p");
            note.textContent = nodes.length ? "" : "没有匹配的章节。";
            if (index.size < Object.keys(pages).length) note.textContent += fileMode ? "本地打开时仅搜索本页正文和各页名称。" : "暂时仅搜索已加载的页面。";
            results.append(note);
        }
        results.scrollTop = 0;
    }
    function openSearch() {
        if (search.open || zoom.open) return;
        setOpen(false);
        box.value = "";
        render();
        search.showModal();
        box.focus();
        if (!fileMode) pending ??= loadPages().then(render);
    }
    document.querySelector(".find").addEventListener("click",openSearch);
    document.addEventListener("keydown", e => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            openSearch();
        }
    });
    box.addEventListener("input",render);
    search.addEventListener("click",e => {
        if (e.target === search || e.target.closest("a,button")) search.close();
    });
    search.addEventListener("keydown", e => {
        if (e.isComposing) return;
        const first = results.querySelector("a");
        if (e.target === box && e.key === "Enter") first?.click();
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            if (e.key === "ArrowDown") (e.target.closest("a")?.nextElementSibling || first)?.focus();
            else (e.target.closest("a")?.previousElementSibling || box).focus();
        }
    });
    document.documentElement.classList.add("enhanced");
    highlight();
})();

/* Preserve the previous counter keys on the public site. Previews stay offline. */
(async () => {
    const counter = document.getElementById("visit-counter");
    if (!counter || location.hostname !== "daoyanxiaoz.github.io") return;
    try {
        const day = new Date().toISOString().slice(0,10);
        async function read(key, counted, cacheKey, onCount) {
            const url = "https://abacus.jasoncameron.dev/" + (counted ? "get" : "hit") + "/maapvz/" + key;
            try {
                const res = await fetch(url);
                if (!res.ok) throw new Error("Counter unavailable");
                const {value} = await res.json();
                if (!Number.isSafeInteger(value)) return null;
                if (!counted) onCount();
                localStorage.setItem(cacheKey, String(value));
                return value;
            } catch {
                return counted ? localStorage.getItem(cacheKey) : null;
            }
        }
        const [daily,total] = await Promise.all([
            read("daily-" + day, localStorage.getItem("maapvz_visit_date") === day &&
                localStorage.getItem("maapvz_daily_counted") === "true", "maapvz_daily_cache", () => {
                    localStorage.setItem("maapvz_visit_date",day);
                    localStorage.setItem("maapvz_daily_counted","true");
                }),
            read("total", localStorage.getItem("maapvz_total_counted") === "true", "maapvz_total_cache",
                () => localStorage.setItem("maapvz_total_counted","true"))
        ]);
        if (daily != null && total != null) counter.textContent = "今日访问 " + daily + "  ·  累计 " + total;
    } catch { /* Browser storage may be disabled. */ }
})();
