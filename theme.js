// Vidro: lets the user pick a wallpaper and takes the theme colours from it.
// The image is processed here and stays in this Spotify's localStorage.
(function vidro() {
    const KEY = "vidro:wallpaper";
    const HINT = "vidro:hint-shown";
    const WIDTH = 960, HEIGHT = 540, BLUR = 14;
    const BINS = 24;
    const root = document.documentElement.style;

    const pt = (Spicetify?.Locale?.getLocale?.() || navigator.language).toLowerCase().startsWith("pt");
    const t = (en, ptText) => (pt ? ptText : en);

    function hsv(r, g, b) {
        const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
        let h = 0;
        if (d) {
            if (max === r) h = ((g - b) / d + 6) % 6;
            else if (max === g) h = (b - r) / d + 2;
            else h = (r - g) / d + 4;
        }
        return [h / 6, max ? d / max : 0, max];
    }

    function rgb(h, s, v) {
        return [5, 3, 1].map((n) => {
            const k = (n + h * 6) % 6;
            return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))));
        });
    }

    // Average hue and saturation of the most common colour family.
    function mainColour(points, isValid) {
        const bins = Array.from({ length: BINS }, () => [0, 0, 0, 0]); // weight, r, g, b
        for (const [r, g, b] of points) {
            const [h, s, v] = hsv(r, g, b);
            if (!isValid(s, v)) continue;
            const bin = bins[Math.round(h * BINS) % BINS], w = s * v;
            [1, r, g, b].forEach((x, i) => (bin[i] += w * x));
        }
        const best = bins.reduce((a, b) => (b[0] > a[0] ? b : a));
        if (!best[0]) return { weight: 0, h: 0, s: 0 };
        const [h, s] = hsv(...best.slice(1).map((x) => x / best[0]));
        return { weight: best[0] / points.length, h, s };
    }

    function canvas(width, height) {
        const el = Object.assign(document.createElement("canvas"), { width, height });
        return [el, el.getContext("2d", { willReadFrequently: true })];
    }

    function pixels(source, width, height) {
        const [, ctx] = canvas(width, height);
        ctx.drawImage(source, 0, 0, width, height);
        const { data } = ctx.getImageData(0, 0, width, height);
        const points = [];
        for (let i = 0; i < data.length; i += 4) points.push([data[i] / 255, data[i + 1] / 255, data[i + 2] / 255]);
        return points;
    }

    // Image, or a frame from the start of a video.
    async function open(file) {
        if (!file.type.startsWith("video/")) return createImageBitmap(file);
        const video = Object.assign(document.createElement("video"), { muted: true, preload: "auto" });
        const url = URL.createObjectURL(file);
        try {
            await new Promise((resolve, reject) => {
                video.onseeked = resolve;
                video.onerror = () => reject(new Error("unsupported video"));
                video.onloadeddata = () => (video.currentTime = Math.min(0.1, video.duration / 2 || 0));
                setTimeout(() => reject(new Error("video timeout")), 15000);
                video.src = url;
            });
            return await createImageBitmap(video);
        } finally {
            URL.revokeObjectURL(url);
        }
    }

    async function build(file) {
        const image = await open(file);

        // Accent: the most common vivid colour. Almost colourless: light grey.
        const points = pixels(image, 320, 180);
        const vivid = mainColour(points, (s, v) => s > 0.45 && v > 0.35);
        const accent = vivid.weight < 0.002 ? [0, 0] : [vivid.h, Math.min(Math.max(vivid.s, 0.45), 0.62)];

        // Glass: the main colour, very dark. Almost colourless: neutral.
        const main = mainColour(points, () => true);
        const tint = main.weight < 0.015 ? rgb(0, 0, 0.1) : rgb(main.h, Math.min(main.s, 0.65), 0.1);

        // Blurred copy that covers the canvas, drawn past the edges so they do not fade.
        const [blurred, ctx] = canvas(WIDTH, HEIGHT);
        const scale = Math.max((WIDTH + 4 * BLUR) / image.width, (HEIGHT + 4 * BLUR) / image.height);
        const w = image.width * scale, h = image.height * scale;
        ctx.filter = `blur(${BLUR}px) saturate(1.25)`;
        ctx.drawImage(image, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h);

        // Darkens it enough for white text.
        const light = pixels(blurred, 64, 36).map(([r, g, b]) => 0.21 * r + 0.72 * g + 0.07 * b).sort((a, b) => a - b);
        const dim = Math.min(0.85, 0.4 / Math.max(light[Math.floor(light.length * 0.95)], 0.01));
        ctx.filter = "none";
        ctx.fillStyle = `rgba(0, 0, 0, ${1 - dim})`;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        return { wall: blurred.toDataURL("image/jpeg", 0.85), accent, tint };
    }

    function colours({ accent: [h, s], tint }) {
        const panel = (add) => tint.map((c) => Math.min(c + add, 255));
        return {
            main: panel(0), sidebar: panel(0), player: panel(0),
            "main-elevated": panel(14), card: panel(18), highlight: panel(22),
            notification: panel(25), "highlight-elevated": panel(32), "tab-active": panel(36),
            button: rgb(h, s, 0.94), "button-active": rgb(h, s * 0.85, 1),
        };
    }

    function apply(theme) {
        root.setProperty("--wall", `url("${theme.wall}")`);
        root.setProperty("--tint", theme.tint.join(", "));
        for (const [name, value] of Object.entries(colours(theme))) {
            root.setProperty(`--spice-${name}`, `rgb(${value.join(", ")})`);
            root.setProperty(`--spice-rgb-${name}`, value.join(","));
        }
    }

    function reset() {
        localStorage.removeItem(KEY);
        root.removeProperty("--wall");
        root.removeProperty("--tint");
        for (const name of Object.keys(colours({ accent: [0, 0], tint: [0, 0, 0] }))) {
            root.removeProperty(`--spice-${name}`);
            root.removeProperty(`--spice-rgb-${name}`);
        }
    }

    // The input stays in the page so the file dialog is not garbage collected.
    const input = Object.assign(document.createElement("input"), {
        type: "file", accept: "image/*,video/*", id: "vidro-wallpaper", hidden: true,
    });
    input.onchange = async () => {
        const [file] = input.files;
        input.value = "";
        if (!file) return;
        try {
            const theme = await build(file);
            apply(theme);
            localStorage.setItem(KEY, JSON.stringify(theme));
        } catch (error) {
            console.error("[Vidro]", error);
            const message = file.type.startsWith("video/")
                ? t("Spotify cannot play this video. Try a WebM, or a screenshot of it.",
                    "O Spotify não abre este vídeo. Tente um WebM ou uma captura dele.")
                : t("Vidro could not open this file. Try a PNG or JPG image.",
                    "O Vidro não conseguiu abrir este arquivo. Tente uma imagem PNG ou JPG.");
            Spicetify.showNotification(message, true);
        }
    };

    try {
        const saved = JSON.parse(localStorage.getItem(KEY));
        if (saved) apply(saved);
    } catch (error) {
        console.error("[Vidro]", error);
        reset();
    }

    (function menu() {
        if (!document.body || !Spicetify?.Menu || !Spicetify.showNotification) return setTimeout(menu, 300);
        document.getElementById(input.id)?.remove();
        document.body.append(input);
        new Spicetify.Menu.SubMenu("Vidro", [
            new Spicetify.Menu.Item(t("Choose wallpaper", "Escolher wallpaper"), false, () => input.click()),
            new Spicetify.Menu.Item(t("Remove wallpaper", "Remover wallpaper"), false, reset),
        ]).register();
        if (!localStorage.getItem(KEY) && !localStorage.getItem(HINT)) {
            localStorage.setItem(HINT, "1");
            Spicetify.showNotification(t("Vidro: click your profile picture to choose a wallpaper",
                "Vidro: clique na sua foto de perfil para escolher um wallpaper"), false, 8000);
        }
    })();
})();
