// The questionnaire only changes which device answers are shown. General
// questions, their original IDs, and log export stay available at every step.
(() => {
    "use strict";
    // Older issue reports and bookmarks point to the former section on this page.
    function followLogGuide() {
        if (location.hash !== "#" + encodeURIComponent("最后手段")) return false;
        location.replace("导出日志.html");
        return true;
    }
    if (followLogGuide()) return;
    window.addEventListener("hashchange",followLogGuide);
    const panel = document.querySelector(".device-help");
    const bar = panel.querySelector(".device-bar");
    const steps = panel.querySelector(".device-steps");
    const all = panel.querySelector(".device-all");
    const title = panel.querySelector("h2");
    const options = panel.querySelector(".device-options");
    const library = panel.querySelector(".device-library");
    const answers = [...library.querySelectorAll("details[data-key]")];
    const answerByKey = new Map(answers.map(answer => [answer.dataset.key, answer]));
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const systems = {win:"Windows", android:"安卓", mac:"macOS", ios:"iOS"};
    const emulators = {mumu:"MuMu 模拟器", ld:"雷电模拟器", other:"其他模拟器"};
    const brands = {mi:"小米 / Redmi", vivo:"vivo / iQOO", oppo:"OPPO", huawei:"华为", honor:"荣耀", other:"其他品牌"};
    let system;
    let resize;
    const paths = {
        win:"M3 5l8-1v7H3zM13 3.8 21 3v8h-8zM3 13h8v7l-8-1zM13 13h8v8l-8-.8z",
        android:"M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2zM10 5h4M11 19h2",
        mac:"M4 17V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v11M2 17h20l-2 3H4zM9 17h6",
        ios:"M8 2h8q3 0 3 3v14q0 3-3 3H8q-3 0-3-3V5q0-3 3-3zM10.5 5h3M10 19h4",
        mumu:"M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5",
        ld:"M14 2 4 14h7l-1 8L20 10h-7z",
        other:"M5 12h.1M12 12h.1M19 12h.1",
        arrow:"M4 12h16m-7-7 7 7-7 7",
        check:"m5 12 5 5L20 7"
    };
    function symbol(name) {
        const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
        const path = document.createElementNS(svg.namespaceURI,"path");
        svg.setAttribute("aria-hidden","true");
        svg.setAttribute("viewBox","0 0 24 24");
        path.setAttribute("d",paths[name] || paths.android);
        svg.append(path);
        return svg;
    }
    function button(label,className) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = className;
        button.textContent = label;
        return button;
    }
    function step(n,label,done = false) {
        const item = document.createElement("span");
        const badge = document.createElement("b");
        badge.append(done ? symbol("check") : String(n));
        item.append(badge,label);
        return item;
    }
    function choices(list) {
        options.replaceChildren();
        options.hidden = !list;
        if (!list) return;
        for (const [key,name] of Object.entries(list)) {
            const option = button("","device-choice");
            option.dataset.choice = key;
            const text = document.createElement("span");
            text.textContent = name;
            option.append(symbol(key),text,symbol("arrow"));
            options.append(option);
        }
    }
    function recommend(device) {
        if (system === "ios") return ["ios"];
        if (system === "android") {
            const shared = ["shizuku-pair","shizuku-restart","background","channel"];
            if (device === "mi") return ["mi-adb","mi","mi-pair","service",...shared];
            const general = ["service","shizuku-adb",...shared];
            return device === "other" ? general : [device,...general];
        }
        const general = ["connect","screen"];
        if (device === "other") return general;
        return [device === "mumu" ? system + "-mumu" : "ld",...general];
    }
    function render(mode,device,interactive = false) {
        const animate = interactive && !reduced.matches && !!panel.animate;
        const height = panel.offsetHeight;
        resize?.cancel();
        const phone = system === "android";
        const devices = phone ? brands : emulators;
        const first = mode === "system";
        const second = mode === "device";
        const result = mode === "result";
        const catalog = mode === "all";
        const ios = result && system === "ios";
        const keys = result ? recommend(device) : mode === "linked" ? [device] : [];
        panel.dataset.mode = ios ? "ios" : mode;
        bar.hidden = false;
        all.hidden = catalog;
        steps.replaceChildren();
        if (first || second) {
            steps.append(step(1,first ? "选择系统" : systems[system],second),
                step(2,first ? "选择设备" : phone ? "选择品牌" : "选择模拟器"));
        } else if (result) {
            steps.append(step(1,systems[system],true));
            if (!ios) steps.append(step(2,devices[device],true));
        }
        if (result && !ios) steps.append(button("更换设备","device-back"));
        if (!first) steps.append(button(second ? "上一步" : "重新选择","device-reset"));
        const heading = first ? "你在哪个系统上运行 MaaPVZ？"
            : second ? (phone ? "你用的是哪个品牌的手机？" : "你使用哪款模拟器？")
            : ios ? "iOS 暂未适配"
            : catalog ? "全部设备问题"
            : result ? "优先查看这些问题" : "设备问题";
        title.querySelector("span").textContent = heading;
        choices(first ? systems : second ? devices : null);
        options.classList.toggle("device-grid",second);
        library.hidden = first || second;
        // Keep the chosen device's own answers ahead of the shared ones.
        if (result) library.prepend(...keys.map(key => answerByKey.get(key)));
        if (catalog) library.replaceChildren(...answers);
        for (const answer of answers) {
            const key = answer.dataset.key;
            answer.hidden = !catalog && !keys.includes(key);
            answer.open = keys[0] === key;
        }
        if (!interactive) return;
        // An answer found through search may have a deep link of its own.
        if (location.hash) history.replaceState(history.state,"",location.pathname + location.search);
        title.focus({preventScroll:true});
        if (panel.getBoundingClientRect().top < document.querySelector(".bar").offsetHeight) {
            panel.scrollIntoView({block:"start",behavior:"instant"});
        }
        if (!animate) return;
        const easing = "cubic-bezier(.2,.78,.22,1)";
        const end = panel.offsetHeight;
        if (height !== end) {
            resize = panel.animate([{height:height+"px",overflow:"clip"},{height:end+"px",overflow:"clip"}],
                {duration:310,easing});
        }
        const rows = (library.hidden ? options : library).children;
        let i = 0;
        for (const row of rows) {
            if (!row.hidden) row.animate([{opacity:0,transform:"translateY(8px)"},{opacity:1,transform:"none"}],
                {duration:245,delay:Math.min(i++,4)*26,fill:"backwards",easing});
        }
    }
    panel.addEventListener("click",event => {
        const b = event.target.closest("button");
        if (!b) return;
        if (b === all) return render("all",null,true);
        if (b.matches(".device-reset")) return render("system",null,true);
        if (b.matches(".device-back")) return render("device",null,true);
        const choice = b.dataset.choice;
        if (!choice) return;
        if (panel.dataset.mode === "system") {
            system = choice;
            return render(system === "ios" ? "result" : "device",null,true);
        }
        render("result",choice,true);
    });
    function followAnswer() {
        const answer = answers.find(el => location.hash === "#" + encodeURIComponent(el.id));
        if (!answer) return;
        render("linked",answer.dataset.key);
        panel.scrollIntoView({block:"start",behavior:"instant"});
    }
    render("system");
    followAnswer();
    window.addEventListener("hashchange",followAnswer);
})();
