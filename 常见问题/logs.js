(() => {
    const copy = document.querySelector(".feedback-bar button");
    const template = document.getElementById("反馈模板");
    const label = copy.textContent;
    let reset;
    copy.hidden = false;
    copy.addEventListener("click", async () => {
        clearTimeout(reset);
        try {
            await navigator.clipboard.writeText(template.textContent);
            copy.textContent = "已复制";
        } catch {
            // Local files and non-secure origins may not have clipboard access.
            const selection = window.getSelection();
            selection.selectAllChildren(template);
            copy.textContent = "已选中，请手动复制";
        }
        reset = setTimeout(() => { copy.textContent = label; }, 2600);
    });
})();
