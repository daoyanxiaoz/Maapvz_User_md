(() => {
    "use strict";
    const article = document.querySelector(".rp-doc");
    const root = new URL(".", document.currentScript.src);
    const toc = document.querySelector(".toc");
    const menu = document.querySelector(".menu");
    const current = document.body.dataset.page;
    const reduceMotion = matchMedia("(prefers-reduced-motion:reduce)");
    const canAnimate = () => !reduceMotion.matches && !!Element.prototype.animate;
    const settle = "cubic-bezier(.2,.8,.24,1)";
    const pages = {
        "index.html": "用户手册",
        "功能教学.html": "功能教学",
        "常见问题/常见问题.html": "常见问题",
        "常见问题/导出日志.html": "导出日志与调试模式",
        "无尽/作业集使用教程.html": "使用作业集",
        "无尽/作业集.html": "编辑作业集",
        "无尽/卡面收集教程.html": "卡面收集",
        "悬浮窗/获取悬浮窗控件ID.html": "获取悬浮窗控件 ID",
        "开发文档.html": "开发文档",
        "开发文档/开发规范.html": "开发规范",
        "开发文档/开发文档.html": "开发指南",
        "无尽/无尽挑战.html": "旧版无尽挑战"
    };
    const headings = "h2[id],h3[id]";
    const title = node => node.dataset.title || node.textContent.replace(/^#?\s*(?:\d+\.(?!\d)\s*)?/, "").trim();
    const link = (href, label) => {
        const a = document.createElement("a");
        a.href = href;
        a.textContent = label;
        return a;
    };
    const icons = {
        快速开始:"M9 15 4 14l-2-2 5-3 3 1M9 15 8 12C13 4 17 3 21 3c0 5-2 10-9 13l-3-1Zm3 1 1 2-3 4-2-5M5 17l-3 4 4-2m9-10h1v1h-1z",
        任务预设:"M4 6h5m4 0h7M4 12h9m4 0h3M4 18h2m4 0h10M9 4h4v4H9zm4 6h4v4h-4zm-7 6h4v4H6z",
        登录与日常:"M4 5h16v16H4zM4 9h16M8 3v4m8-4v4m-7 8 2 2 4-5",
        战斗任务:"M3 3h4l12 13-3 3L3 7V3zm11 17 6-6m-2 4 3 3M3 21l3-3m-2-4 6 6M6 16l3-3m4-4 4-6h4v4l-5 5",
        活动与维护:"M3 9h18v4H3zm2 4v8h14v-8m-7-4v12m0-12C2 9 5 0 9 4c2 2 3 5 3 5s1-3 3-5c4-4 7 5-3 5",
        无尽挑战:"M10 10C0 0 0 24 10 14l4-4c10-10 10 14 0 4",
        反馈与参与开发:"M4 3h16v14H9l-5 4V3zm4 5h8m-8 4h5",
        鸣谢:"M12 21 4 13C-2 5 7 0 12 7c5-7 14-2 8 6z",
        展开:"m9 6 6 6-6 6"
    };
    function icon(path) {
        const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
        const line = document.createElementNS(svg.namespaceURI,"path");
        svg.setAttribute("aria-hidden","true");
        svg.setAttribute("viewBox","0 0 24 24");
        line.setAttribute("d",path);
        svg.append(line);
        return svg;
    }
    const sections = [...article.querySelectorAll(headings)];
    const chapters = toc.querySelector(".chapters");
    chapters.replaceChildren();
    const folds = new WeakMap();
    function expand(group, open, manual = false) {
        const toggle = group.previousElementSibling;
        if (toggle.getAttribute("aria-expanded") === String(open)) return;
        const start = group.getBoundingClientRect().height;
        folds.get(group)?.cancel();
        toggle.setAttribute("aria-expanded",String(open));
        group.inert = !open;
        if (!manual || !canAnimate()) {
            group.hidden = !open;
            return;
        }
        group.hidden = false;
        const end = group.offsetHeight;
        const frame = h => ({height:h+"px",opacity:h/end,overflow:"hidden",paddingBlock:Math.min(5,h/2)+"px"});
        const fold = group.animate([frame(start),frame(open ? end : 0)],{
            duration:open ? 300 : 200,easing:settle
        });
        folds.set(group,fold);
        fold.onfinish = () => {
            if (folds.get(group) !== fold) return;
            group.hidden = !open;
            folds.delete(group);
        };
    }
    let chapter;
    let chapterNumber = 0;
    const entries = sections.map((heading, i) => {
        const label = title(heading);
        heading.dataset.title = label;
        const permalink = link("#" + heading.id, "#");
        permalink.className = "rp-header-anchor";
        permalink.setAttribute("aria-label", "跳转到" + label);
        heading.prepend(permalink);
        const item = link("#" + heading.id, heading.dataset.toc || label.replace(/（beta）$/i, ""));
        item.className = "level" + heading.tagName.slice(1);
        if (heading.matches("h2")) {
            chapter = document.createElement("div");
            chapter.className = "chapter";
            chapters.append(chapter);
            chapter.append(item);
            chapterNumber += 1;
            const symbol = label === "首次设置与任务预设" ? icons.快速开始 : icons[label];
            if (symbol) item.prepend(icon(symbol));
            else item.dataset.number = String(chapterNumber).padStart(2,"0");
            if (sections[i+1]?.matches("h3")) {
                const toggle = document.createElement("button");
                const group = document.createElement("div");
                group.className = "subchapters";
                group.id = "chapter-" + i;
                toggle.setAttribute("aria-controls",group.id);
                toggle.setAttribute("aria-label",label + "的子目录");
                toggle.append(icon(icons.展开));
                toggle.addEventListener("click", () => expand(group,toggle.getAttribute("aria-expanded") !== "true",true));
                item.addEventListener("click", () => expand(group,true));
                chapter.append(toggle,group);
                expand(group, current === "常见问题/常见问题.html");
            }
        } else {
            (chapter?.querySelector(".subchapters") || chapters).append(item);
        }
        return item;
    });

    const setOpen = open => {
        toc.classList.toggle("open", open);
        document.querySelector("main").inert = open;
        menu.setAttribute("aria-expanded", String(open));
        menu.querySelector("span").textContent = open ? "收起" : "目录";
    };
    menu.addEventListener("click", () => {
        setOpen(!toc.classList.contains("open"));
        if (toc.classList.contains("open")) {
            const selected = toc.querySelector('[aria-current="location"]');
            const y = selected ? selected.getBoundingClientRect().top - toc.getBoundingClientRect().top + toc.scrollTop : 0;
            toc.scrollTop = y > toc.clientHeight - 70 ? y - toc.clientHeight / 3 : 0;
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
        if (scrollY > 0 && window.innerHeight + scrollY >= document.documentElement.scrollHeight - 1) {
            const target = entries.findIndex(a => a.hash === location.hash);
            index = target >= 0 && sections[target].getBoundingClientRect().top >= threshold - 50
                ? target : entries.length - 1;
        }
        if (index === active) return;
        entries[active]?.removeAttribute("aria-current");
        active = index;
        const a = entries[index];
        if (!a) return;
        if (a.parentElement.classList.contains("subchapters")) expand(a.parentElement,true);
        a.setAttribute("aria-current", "location");
        if (toc.clientHeight && !toc.classList.contains("open")) {
            const offset = a.getBoundingClientRect().top - toc.getBoundingClientRect().top;
            if (offset < 0 || offset > toc.clientHeight - a.offsetHeight) {
                toc.scrollTop += offset - toc.clientHeight / 3;
            }
        }
    }
    window.addEventListener("scroll", highlight, {passive:true});
    window.addEventListener("resize", () => {
        if (window.matchMedia("(min-width:921px)").matches) setOpen(false);
        highlight();
    });

    function replay(element, name) {
        if (!element || reduceMotion.matches) return;
        element.classList.remove(name);
        void element.offsetWidth;
        element.classList.add(name);
    }
    // Keep both setup paths readable without JavaScript and addressable by URL.
    const tabs = [...article.querySelectorAll(".platform-links a")];
    if (tabs.length) {
        const platforms = article.querySelector(".platforms");
        const setup = document.getElementById("快速开始");
        const panels = tabs.map(a => document.getElementById(decodeURIComponent(a.hash.slice(1))));
        const progress = document.createElement("div");
        progress.className = "step-progress";
        progress.setAttribute("role","status");
        const count = document.createElement("span");
        const hint = document.createElement("span");
        const meter = document.createElement("span");
        meter.className = "meter";
        progress.append(hint,meter,count);
        platforms.querySelector(".platform-links").after(progress);
        function update(panel) {
            const done = panel.querySelectorAll('[aria-pressed="true"]').length;
            const total = panel.querySelectorAll(".step-check").length;
            if (count.textContent && count.textContent !== done + " / " + total && canAnimate()) {
                count.animate([{opacity:.5, transform:"translateY(5px)"},{opacity:1,transform:"translateY(0)"}],
                    {duration:250,easing:settle});
            }
            count.textContent = done + " / " + total;
            hint.textContent = done === total ? "已完成全部步骤" : done ? "已完成" : "点击步骤标题标记完成";
            meter.style.setProperty("--amount",done / total);
        }
        panels.forEach((panel,i) => {
            tabs[i].setAttribute("aria-controls",panel.id);
            panel.querySelectorAll(".steps li > strong").forEach((label,n) => {
                const key = "maapvz.setup." + panel.id + "." + n;
                const button = document.createElement("button");
                const badge = document.createElement("span");
                button.className = "step-check";
                button.type = "button";
                badge.className = "step-badge";
                badge.setAttribute("aria-hidden","true");
                badge.dataset.step = n + 1;
                badge.append(icon("M5 12l5 5 9-10"));
                label.replaceWith(button);
                button.append(badge,label);
                function mark(done) {
                    button.setAttribute("aria-pressed",String(done));
                    button.title = done ? "取消完成标记" : "标记为完成";
                }
                try { mark(sessionStorage.getItem(key) === "1"); }
                catch { mark(false); }
                button.addEventListener("click",() => {
                    const done = button.getAttribute("aria-pressed") !== "true";
                    mark(done);
                    update(panel);
                    try { sessionStorage.setItem(key,done ? "1" : "0"); }
                    catch { /* Check marks still work when storage is disabled. */ }
                });
            });
        });
        let resizing;
        function choose(index, animate) {
            const panel = panels[index];
            const start = platforms.getBoundingClientRect().height;
            resizing?.cancel();
            panels.forEach((item,i) => {
                item.hidden = i !== index;
                if (i === index) tabs[i].setAttribute("aria-current","true");
                else tabs[i].removeAttribute("aria-current");
            });
            platforms.classList.toggle("phone",index === 1);
            update(panel);
            // Browsers perform their own fragment scroll once the document loads.
            // Include the heading, introduction and tabs even in that second scroll.
            panel.style.scrollMarginTop = (panel.offsetTop - setup.offsetTop) + "px";
            if (!animate || reduceMotion.matches) return;
            replay(panel,"switching");
            const end = platforms.getBoundingClientRect().height;
            if (start !== end) resizing = platforms.animate(
                [{height:start+"px"},{height:end+"px"}],
                {duration:390,easing:"cubic-bezier(.2,.75,.2,1)"}
            );
        }
        function followHash() {
            const index = tabs.findIndex(a => a.hash === location.hash);
            if (index < 0) return;
            choose(index,true);
            setup.scrollIntoView();
        }
        choose(0,false);
        followHash();
        window.addEventListener("hashchange",followHash);
        tabs.forEach((tab,i) => tab.addEventListener("click",e => {
            if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            choose(i,true);
            history.replaceState(null, "", tab.hash);
        }));
    }

    // Animate from the actual control, including when browser zoom or wrapping
    // changes its size. A second interaction takes over the previous motion.
    const panelMotion = new WeakMap();
    function movePanel(dialog, target, frames, closing = false) {
        panelMotion.get(dialog)?.cancel();
        dialog.classList.toggle("leaving",closing);
        if (!canAnimate() || !frames) {
            if (closing) dialog.close();
            return;
        }
        const animation = target.animate(frames, {
            duration:closing ? 205 : 380,
            direction:closing ? "reverse" : "normal",
            easing:closing ? "cubic-bezier(.42,0,.8,.36)" : "cubic-bezier(.21,.8,.23,1)"
        });
        panelMotion.set(dialog,animation);
        animation.onfinish = () => {
            if (panelMotion.get(dialog) !== animation) return;
            panelMotion.delete(dialog);
            if (closing) dialog.close();
        };
    }
    function closeOnEscape(dialog, hide) {
        dialog.addEventListener("cancel",e => {
            e.preventDefault();
            hide();
        });
        dialog.addEventListener("close",() => {
            panelMotion.get(dialog)?.cancel();
            panelMotion.delete(dialog);
            dialog.classList.remove("leaving");
        });
    }
    const zoom = document.querySelector(".preview");
    const photo = zoom.querySelector("img");
    let thumbnail;
    function imageFrames(from, to) {
        if (!from.width || !to.width || !to.height) return null;
        const scale = from.width / to.width;
        return [
            {transform:"translate(" + (from.left-to.left) + "px," + (from.top-to.top) + "px) scale(" + scale + ")",borderRadius:"10px"},
            {transform:"translate(0,0) scale(1)",borderRadius:"0px"}
        ];
    }
    function hidePhoto() {
        if (zoom.classList.contains("leaving")) return;
        const rect = photo.getBoundingClientRect();
        panelMotion.get(zoom)?.cancel();
        // In the original-resolution view the picture can be much larger than
        // the viewport. Return to the fitted bounds before the final shrink.
        if (zoom.classList.contains("full-size")) displayFullSize(false);
        const base = photo.getBoundingClientRect();
        const frames = imageFrames(thumbnail.getBoundingClientRect(),base);
        if (frames) frames[1] = imageFrames(rect,base)?.[0] || frames[1];
        movePanel(zoom,photo,frames,true);
    }
    closeOnEscape(zoom,hidePhoto);
    for (const img of article.querySelectorAll("img")) {
        if (img.closest("a")) continue;
        img.tabIndex = 0;
        img.setAttribute("role","button");
        img.setAttribute("aria-label","放大查看 " + img.alt);
        const show = () => {
            thumbnail = img;
            const from = img.getBoundingClientRect();
            photo.src = img.currentSrc || img.src;
            photo.alt = img.alt;
            zoom.showModal();
            const expandPhoto = () => {
                if (zoom.open && !zoom.classList.contains("leaving") && thumbnail === img) {
                    movePanel(zoom,photo,imageFrames(from,photo.getBoundingClientRect()));
                }
            };
            if (photo.complete) expandPhoto();
            else photo.onload = expandPhoto;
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
        if (zoom.classList.contains("leaving")) return;
        if (e.target === zoom || e.target.closest(".dismiss")) hidePhoto();
        else if (e.target === original || e.target === photo) {
            const from = photo.getBoundingClientRect();
            panelMotion.get(zoom)?.cancel();
            displayFullSize(!zoom.classList.contains("full-size"));
            if (e.target === photo && zoom.classList.contains("full-size")) {
                const x = (e.clientX-from.left) / from.width;
                const y = (e.clientY-from.top) / from.height;
                area.scrollTo(x*photo.offsetWidth-area.clientWidth/2,y*photo.offsetHeight-area.clientHeight/2);
            }
            movePanel(zoom,photo,imageFrames(from,photo.getBoundingClientRect()));
        }
    });
    zoom.addEventListener("close", () => {
        displayFullSize(false);
        photo.onload = null;
        photo.removeAttribute("src");
        thumbnail = null;
    });

    // Search reads only our static guides. Direct file opens keep local text search.
    const search = document.querySelector(".search");
    const findButton = document.querySelector(".find");
    const box = search.querySelector("input");
    const results = search.querySelector(".results");
    const paths = Object.keys(pages);
    const shortcuts = [
        ["连接设备", "index.html", "桌面端"],
        ["安装 Android 客户端", "index.html", "安卓端"],
        ["导入作业集", "无尽/作业集使用教程.html", "导入作业集"],
        ["选卡失败", "常见问题/常见问题.html", "选卡失败"]
    ];
    // Announce the count, not every paragraph in the results list.
    results.removeAttribute("aria-live");
    const meta = document.createElement("div");
    meta.className = "search-meta";
    const summary = document.createElement("span");
    summary.setAttribute("role","status");
    const keys = document.createElement("span");
    keys.textContent = "↑ ↓ 选择　Enter 打开　Esc 关闭";
    meta.append(summary,keys);
    search.append(meta);
    function destination(path, id) {
        const hash = id ? "#" + id : "";
        return path === current ? hash || "#top" : new URL(path,root).href + hash;
    }
    function searchGroup(label) {
        const group = document.createElement("section");
        const heading = document.createElement("h2");
        heading.textContent = label;
        group.append(heading);
        return group;
    }
    function directory() {
        const quick = searchGroup("常用直达");
        quick.className = "search-quick";
        for (const [label,path,id] of shortcuts) quick.append(link(destination(path,id),label));
        const groups = ["使用指南","无尽挑战","参与开发"].map(searchGroup);
        for (const path of paths) {
            const group = path.startsWith("无尽/") ? groups[1] : path.startsWith("开发") ? groups[2] : groups[0];
            group.append(link(destination(path),pages[path]));
        }
        const guide = document.createElement("div");
        guide.className = "search-directory";
        guide.append(...groups);
        results.replaceChildren(quick, guide);
    }
    const index = new Map();
    // Translate common reports into the headings used by the troubleshooting guide.
    const symptoms = {
        设备连接:"连不上 连接失败 连不上模拟器 无法连接 识别不到设备 连接不上 点击没反应 点不准",
        资源预设配置:"存档错误 进度不对 进错服 账号错了",
        选卡失败:"识别失败 不选卡 无法选卡 种错 选错植物",
        关卡错位:"关卡进度不对 跳关 卡关",
        作业集未生效:"没生效 没有生效 没更新",
        后台保活:"闪退 中断 游戏重启",
        导出日志:"日志导出 日志包 运行记录 导出记录",
        电脑日志:"桌面端导出日志 电脑导出日志",
        安卓日志:"安卓导出日志 手机导出日志",
        调试模式:"调试日志 截图模式 保存截图 debug",
        反馈问题:"提交日志 报错 问题反馈 反馈模板"
    };
    const fold = s => s.toLowerCase().replace(/\s+/g,"");
    function addPage(path, doc) {
        // A page can have instructions and callouts before its first section.
        let item = {label:pages[path], text:"", snippet:""};
        const items = [item];
        for (const el of doc.children) {
            if (el.matches(headings)) {
                item = {id:el.id, label:title(el), text:"", snippet:""};
                if (path.startsWith("常见问题/")) item.alias = symptoms[el.id];
                items.push(item);
            } else if (el.matches(".device-help")) {
                // Index every device answer, including those outside the current selection.
                for (const answer of el.querySelectorAll(".device-library details[id]")) {
                    const label = title(answer.querySelector("summary"));
                    const snippet = answer.querySelector("p").textContent.trim();
                    items.push({id:answer.id,label,alias:answer.dataset.for,text:fold(answer.textContent),snippet});
                }
            } else if (el.matches(".platforms")) {
                for (const tab of el.querySelectorAll(".platform-links a")) {
                    const id = decodeURIComponent(tab.getAttribute("href").slice(1));
                    const panel = el.querySelector("section[id='" + id + "']");
                    if (!panel) continue;
                    // textContent keeps step titles from both platforms even when one is hidden.
                    const alias = shortcuts.find(([,page,hash]) => page === path && hash === id)?.[0];
                    items.push({id, alias, label:"快速开始 · " + title(tab), text:fold(panel.textContent),
                        snippet:panel.textContent.trim().replace(/\s+/g," ")});
                }
            } else {
                if (!item.id && el.matches("header,nav,details")) continue;
                const text = el.textContent;
                item.text += fold(text);
                item.snippet += text.trim().replace(/\s+/g," ") + " ";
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
    function matchedText(tag, text, terms) {
        const line = document.createElement(tag);
        const folded = text.toLowerCase();
        const term = terms.find(t => folded.includes(t));
        const at = term ? folded.indexOf(term) : 0;
        const start = tag === "span" ? Math.max(0,at - 14) : 0;
        const end = tag === "span" ? start + 55 : text.length;
        if (term) {
            const mark = document.createElement("mark");
            mark.textContent = text.slice(at,at+term.length);
            line.append(start ? "…" : "",text.slice(start,at),mark,text.slice(at+term.length,end));
        } else line.textContent = text.slice(start,end);
        if (text.length > end) line.append("…");
        return line;
    }
    let resizingResults;
    function render() {
        // Preserve a result's visual position as the query narrows. Results that
        // haven't moved stay still, even while the rest of the list is changing.
        if (!search.open || !canAnimate()) return drawResults();
        const height = results.offsetHeight;
        const tops = new Map([...results.children].slice(0,10)
            .filter(node => node.matches("a"))
            .map(node => [node.href,node.getBoundingClientRect().top]));
        resizingResults?.cancel();
        drawResults();
        const end = results.offsetHeight;
        if (height !== end) resizingResults = results.animate(
            [{height:height+"px"},{height:end+"px"}],{duration:205,easing:settle}
        );
        for (const row of [...results.children].slice(0,10)) {
            if (!row.matches("a")) continue;
            const before = tops.get(row.href);
            const delta = before == null ? 7 : before - row.getBoundingClientRect().top;
            if (Math.abs(delta) < 1) continue;
            const y = Math.min(26,Math.max(-26,delta));
            row.animate([{opacity:.72,transform:"translateY(" + y + "px)"},{opacity:1,transform:"translateY(0)"}],
                {duration:180,easing:settle});
        }
    }
    function drawResults() {
        const terms = box.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
        const scope = fileMode ? "本地打开时仅搜索本页正文和各页名称。" :
            index.size < paths.length ? "仅搜索已加载的页面" : "";
        if (!terms.length) {
            directory();
            summary.textContent = fileMode ? scope : "共 " + paths.length + " 篇文档";
            results.scrollTop = 0;
            return;
        }
        const selected = results.contains(document.activeElement) ? document.activeElement.href : null;
        const matches = [];
        const query = terms.join("");
        for (const [path, name] of Object.entries(pages)) {
            const pageMatch = terms.every(t => fold(name).includes(t));
            if (pageMatch) {
                // A partial hit on “旧版无尽挑战” must not outrank the current guide.
                const score = fold(name) === query ? 6 : name.startsWith("旧版") ? 0 : 4;
                matches.push({path, label:name, score});
            }
            for (const it of index.get(path) || []) {
                if (pageMatch && !it.id) continue;
                const primary = fold(it.label + (it.id || "") + (it.alias || ""));
                if (!terms.every(t => (primary + it.text).includes(t))) continue;
                const exact = [it.label,it.id,it.alias].some(value => value && fold(value) === query);
                const score = exact ? 5 : terms.every(t => primary.includes(t)) ? 3 : path === current ? 2 : 1;
                matches.push({path, ...it, score});
            }
        }
        const nodes = matches.sort((a,b) => b.score - a.score).map(it => {
            const a = link(destination(it.path,it.id),"");
            a.append(matchedText("strong",it.label,terms));
            if (it.id) {
                const small = document.createElement("small");
                small.textContent = pages[it.path];
                a.append(small);
            }
            if (it.snippet) a.append(matchedText("span",it.snippet,terms));
            return a;
        });
        results.replaceChildren(...nodes);
        summary.textContent = nodes.length + " 条结果" + (scope ? "　" + scope : "");
        if (!nodes.length) {
            const note = document.createElement("p");
            note.textContent = "没有匹配的章节。试试任务名称，或搜索“连接”“选卡”“日志”。";
            results.append(note);
        }
        if (selected) focusResult(nodes.find(a => a.href === selected) || box);
        else results.scrollTop = 0;
    }
    function searchFrames() {
        const from = findButton.getBoundingClientRect();
        const to = search.getBoundingClientRect();
        const row = search.querySelector(".search-row").offsetHeight;
        const scale = Math.min(.92,from.height / row);
        const dx = from.left-to.left;
        const dy = from.top-to.top;
        const clip = (right,bottom) => "inset(0 " + right + "px " + bottom + "px 0 round 18px)";
        return [
            {opacity:.48,clipPath:clip(Math.max(0,to.width-from.width/scale),to.height-row),
                transform:"translate(" + dx + "px," + dy + "px) scale(" + scale + ")"},
            {opacity:1,clipPath:clip(0,(to.height-row)*.79),
                transform:"translate(" + dx*.08 + "px," + dy*.08 + "px) scale(.97)",offset:.64},
            {opacity:1,clipPath:clip(0,0),transform:"translate(0,0) scale(1)"}
        ];
    }
    function hideSearch() {
        if (search.classList.contains("leaving")) return;
        const opening = panelMotion.get(search);
        if (opening?.playState === "running") {
            search.classList.add("leaving");
            opening.reverse();
            opening.onfinish = () => search.close();
        } else movePanel(search,search,searchFrames(),true);
    }
    closeOnEscape(search,hideSearch);
    search.addEventListener("close",() => resizingResults?.cancel());
    function openSearch() {
        if (zoom.classList.contains("leaving")) zoom.close();
        if (zoom.open) return;
        if (search.open) {
            if (search.classList.contains("leaving")) movePanel(search,search,searchFrames());
            box.focus();
            return;
        }
        setOpen(false);
        box.value = "";
        render();
        search.showModal();
        box.focus();
        movePanel(search,search,searchFrames());
        if (!fileMode) pending ??= loadPages().then(() => {
            if (search.open && box.value.trim()) render();
        });
    }
    findButton.addEventListener("click",openSearch);
    document.addEventListener("keydown", e => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            openSearch();
        }
    });
    box.addEventListener("input", e => { if (!e.isComposing) render(); });
    box.addEventListener("compositionend",render);
    search.addEventListener("click",e => {
        if (e.target.closest("a")) search.close();
        else if (e.target === search || e.target.closest("button")) hideSearch();
    });
    function focusResult(target) {
        target.focus({preventScroll:true});
        if (target === box) results.scrollTop = 0;
        else target.scrollIntoView({block:"nearest",inline:"nearest"});
    }
    search.addEventListener("keydown", e => {
        // Some IMEs report keyCode 229 for the Enter that commits a candidate.
        if (e.isComposing || e.keyCode === 229) return;
        if (e.target === box && e.key === "Enter") {
            e.preventDefault();
            results.querySelector("a")?.click();
        }
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        const links = [...results.querySelectorAll("a")];
        const i = links.indexOf(e.target);
        focusResult(links[i + (e.key === "ArrowDown" ? 1 : -1)] || box);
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
