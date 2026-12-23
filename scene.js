// 帕恰狗聖誕 ASCII 動畫
// 全部畫面都是字元格：先畫背景（燈串、聖誕樹、雪地、標語），
// 再畫帕恰狗（身體不動、頭繞著脖子左右歪），最後在空白處飄雪。

// ---------- 場景大小與位置 ----------
const W = 186;           // 場景寬（字元）
const H = 85;            // 場景高（行）
const ART_X = -21;       // 原圖第 c 欄 → 場景 x = c + ART_X
const ART_Y = 5;         // 原圖第 r 行 → 場景 y = r + ART_Y

// ---------- 動作參數 ----------
const MOTION = {
    swayDeg: 7,          // 歪頭的最大角度
    swayPeriod: 2.8,     // 擺一次來回的秒數
    angleStep: 0.5,      // 角度取整（度），減少邊緣字元亂跳
    pompomLag: 1.1,      // 帽子毛球落後的相位
    pompomDeg: 14,       // 毛球額外甩動的角度
    earDeg: 12,          // 左耳抖動的角度
    blinkEvery: 3.6,     // 幾秒眨一次眼
    blinkLength: 0.16,   // 閉眼多久
    earEvery: 4.3,       // 幾秒甩一次耳朵
    earLength: 0.6,      // 甩耳朵多久
    excitedTime: 3.2,    // 點擊後開心幾秒（眼睛瞇成弧形、說話）
    openTime: 3.9,       // 點領結後，帕恰狗從樹裡擠出來總共幾秒（節奏見 OPEN_BEATS；收回去倒著播、跳過抖和探頭，約 1.2 秒）
    treeBlinkOffset: 1.7, // 樹裡的帕恰狗眨眼跟大帕恰狗錯開幾秒
    treeWiggleEvery: 5,   // 樹收著的時候，幾秒抖一下（好像裡面有東西想出來）
    treeWiggleLength: 0.5, // 每次抖多久
    treeWiggleOffset: 3,  // 第一次抖在打開網頁後第幾秒（跟對話框錯開一點）
    snowCount: 150       // 雪花數量
};

// ---------- 顏色 ----------
const C = {
    line: "#f4ead8",     // 帕恰狗輪廓（奶油白）
    red: "#e8505b",      // 帽子、衣服
    ear: "#c98d58",      // 耳朵
    holly: "#3fbf86",    // 冬青葉
    berry: "#ff4d5e",
    blush: "#ff7aa8",    // 臉紅
    gold: "#f5c84c",     // 禮物盒
    goldDeep: "#d99a1e",
    teal: "#2cc2b0",     // 緞帶
    wire: "#2f6b4f",
    treeA: "#2e8b57",
    treeB: "#3cb371",
    treeEdge: "#7ddc9f",
    trunk: "#9a6431",
    star: "#ffe066",
    snow: "#ffffff",
    snowFar: "#9fb4d6",
    ground: "#e6efff",
    groundDim: "#7f93b8",
    text: "#fff6e0"
};
const BULBS = ["#ff4d5e", "#ffd34d", "#4dd68a", "#5cb8ff", "#ff8fd0"];

// ---------- 原圖處理 ----------
const ART = ART_TEXT.replace(/^\n/, "").replace(/\n$/, "").split("\n");
const ART_W = Math.max(...ART.map(l => l.length));
for (let i = 0; i < ART.length; i++) ART[i] = ART[i].padEnd(ART_W, " ");

const inBox = (r, c, r0, r1, c0, c1) => r >= r0 && r <= r1 && c >= c0 && c <= c1;

// 會跟著擺動的「頭」（含帽子、耳朵、冬青、臉）
function isHead(r, c) {
    // 第 36 行左邊那段臉的輪廓也算頭，往下就躲到蝴蝶結後面
    // 第 47～54 行只取右邊下巴的輪廓，右手（掌）留在身體上不動
    return r <= 35 || (r === 36 && c <= 41) || (r <= 46 && c >= 62) || (r <= 54 && c >= 90);
}

// 眼睛範圍（眨眼、開心時換掉）
const EYES = [
    { r0: 32, r1: 35, c0: 55, c1: 61, blink: [34, 56], happy: [33, 55] },
    { r0: 38, r1: 41, c0: 82, c1: 89, blink: [40, 83], happy: [39, 83] }
];
const EYE_BLINK = ["-==-"];
// 開心：瞇成開口朝下的弧形 ∩
const EYE_HAPPY = [
    " .**. ",
    "**  **",
    "*    *"
];

function makeEyeArt(shape, key) {
    const rows = ART.map(l => l.split(""));
    for (const e of EYES) {
        for (let r = e.r0; r <= e.r1; r++)
            for (let c = e.c0; c <= e.c1; c++) rows[r][c] = " ";
        const [r0, c0] = e[key];
        shape.forEach((line, i) => {
            for (let j = 0; j < line.length; j++)
                if (line[j] !== " ") rows[r0 + i][c0 + j] = line[j];
        });
    }
    return rows.map(r => r.join(""));
}
const ART_BLINK = makeEyeArt(EYE_BLINK, "blink");
const ART_HAPPY = makeEyeArt(EYE_HAPPY, "happy");

// 每一格的顏色（依位置分區）
function artColor(r, c, ch) {
    if (inBox(r, c, 0, 7, 84, 104)) return C.line;                       // 毛球
    if (inBox(r, c, 32, 35, 55, 62) || inBox(r, c, 38, 41, 82, 90)      // 眼睛、鼻子
        || inBox(r, c, 38, 40, 65, 73)) return C.line;
    if (inBox(r, c, 22, 36, 94, 130) && ch === "+") return C.holly;      // 冬青葉
    if (inBox(r, c, 5, 12, 33, 67) || inBox(r, c, 13, 13, 50, 66))       // 左耳
        return ch === "+" ? C.red : C.ear;
    if (inBox(r, c, 6, 23, 105, 130) && ch !== "+") return C.ear;        // 右耳
    if (inBox(r, c, 37, 42, 37, 58) || inBox(r, c, 36, 36, 42, 48))     // 蝴蝶結
        return C.teal;
    if (inBox(r, c, 42, 47, 30, 62) || inBox(r, c, 48, 57, 37, 60)) {   // 禮物盒
        if (ch === "+") return C.teal;
        if (ch === "*" || ch === "#") return C.goldDeep;
        return C.gold;
    }
    if (ch === "+") return C.red;
    return C.line;
}
const ART_COLORS = ART.map((line, r) => line.split("").map((ch, c) => artColor(r, c, ch)));

// ---------- 小工具 ----------
function hash(x, y, s = 0) {
    let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// 一張字元格：寬 w 欄，最左邊那欄是場景的第 ox 欄。
// 主畫面是 (W, 0)；寬螢幕時左右多出來的邊條是 (pad, -pad) 和 (pad, W)，見 buildFrame。
function makeGrid(w = W, ox = 0) {
    const ch = [], col = [];
    for (let y = 0; y < H; y++) {
        ch.push(new Array(w).fill(" "));
        col.push(new Array(w).fill(null));
    }
    return { ch, col, w, ox };
}

const mod = (a, n) => ((a % n) + n) % n;

// x 是場景座標（邊條裡會是負的或 ≥ W）
function put(g, x, y, s, color) {
    for (let i = 0; i < s.length; i++) {
        const xx = x + i - g.ox;
        if (s[i] === "\0" || xx < 0 || xx >= g.w || y < 0 || y >= H) continue;
        g.ch[y][xx] = s[i];
        g.col[y][xx] = color;
    }
}

// ---------- 燈串 ----------
function garlandY(x) {
    return Math.round(2 * Math.sin(Math.PI * (((x % 30) + 30) % 30) / 30));
}

function drawGarland(g, t) {
    for (let x = g.ox; x < g.ox + g.w; x++) {
        const y = garlandY(x);
        const d = garlandY(x + 1) - garlandY(x - 1);
        if (mod(x, 30) === 0) { put(g, x, 0, "*", C.star); continue; }
        put(g, x, y, d > 0 ? "\\" : d < 0 ? "/" : "-", C.wire);
        if (mod(x, 5) === 2) {
            const k = Math.floor(x / 5);
            const color = BULBS[mod(k + Math.floor(t * 3), BULBS.length)];
            const on = Math.sin(t * 5 + k * 1.7) > -0.6;
            put(g, x, y + 1, on ? "o" : ".", on ? color : C.wire);
        }
    }
}

// ---------- 聖誕樹 ----------
// 樹本身是 images 裡那張帕恰狗聖誕樹的貼圖（見下面「帕恰狗聖誕樹」），這裡只放位置
const TREE = {
    cx: 152,             // 樹的中心欄
    bottom: 79           // 樹最下面那一行（再下面是雪地）
};

// 樹下的禮物（擺在樹的前面）
function drawGifts(g) {
    const BIG = [
        "    \\ /    ",
        " .--=O=--. ",
        " |   |   | ",
        " |---+---| ",
        " |   |   | ",
        " '---'---' "
    ];
    const TALL = [
        "  \\/  ",
        ".-||-.",
        "| || |",
        "|-++-|",
        "| || |",
        "| || |",
        "'-''-'"
    ];
    const SMALL = [
        " \\/ ",
        ".||.",
        "|++|",
        "''''"
    ];
    const WIDE = [
        "      \\_/      ",
        ".------|------.",
        "|======+======|",
        "'------'------'"
    ];
    drawGift(g, 121, 74, BIG, [5], "#e8505b", C.star);
    drawGift(g, 132, 73, TALL, [2, 3], C.teal, "#ff8fd0");
    drawGift(g, 139, 76, SMALL, [1, 2], C.gold, "#e8505b");
    drawGift(g, 157, 76, WIDE, [7], "#a78bfa", C.star);
    drawGift(g, 172, 73, TALL, [2, 3], "#4dd68a", "#e8505b");
    drawGift(g, 179, 76, SMALL, [1, 2], "#ff8fd0", C.star);
}

function drawGift(g, x, y, rows, ribbon, color, ribbonColor) {
    rows.forEach((line, i) => {
        // 盒子是實心的：輪廓之間的空白也要蓋掉後面的樹
        const a = line.search(/\S/), b = line.trimEnd().length;
        for (let j = 0; j < line.length; j++) {
            if (line[j] === " ") {
                if (j > a && j < b) put(g, x + j, y + i, " ", null);
                continue;
            }
            const isRibbon = i === 0 || ribbon.includes(j) || line[j] === "=" || line[j] === "+" || line[j] === "O";
            put(g, x + j, y + i, line[j], isRibbon ? ribbonColor : color);
        }
    });
}

// ---------- 雪地與標語 ----------
function drawGround(g, t) {
    for (let x = g.ox; x < g.ox + g.w; x++) {
        const h = hash(x, 80, 7);
        put(g, x, 80, h < 0.15 ? "^" : h < 0.3 ? "-" : "~", C.ground);
        const h2 = hash(x, 81, 7);
        put(g, x, 81, h2 < 0.25 ? "." : h2 < 0.32 ? "*" : h2 < 0.4 ? "'" : " ", C.groundDim);
    }

    const text = "*   M E R R Y    C H R I S T M A S   *";
    const x0 = Math.floor((W - text.length) / 2);
    const shine = ((t * 12) % (text.length + 20)) - 10;
    let n = 0;
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === " ") continue;
        let color = ch === "*" ? C.star : (n++ % 2 ? C.holly : C.red);
        if (Math.abs(i - shine) < 2.5) color = C.text;
        put(g, x0 + i, 83, ch, color);
    }
}

// ---------- 帕恰狗 ----------
// 旋轉做法：把字元圖當成一張「圖片」，每個字元格切成 3×5 個取樣點，
// 每個點反推回原圖（逆旋轉）看落在哪個字上。
//  - 整格都落在線條裡 → 沿用原圖的字（帽子的 + 等紋理會保留）
//  - 只蓋到一部分（邊緣）→ 依覆蓋的形狀挑 / \ | - _ ( ) 等字
// 字元是瘦長的（寬 ≈ 高的 0.55），旋轉要在實際比例下算，才會是正圓弧。

const ASPECT = 0.55;
const SX = 3, SY = 5;                         // 每格取樣點數

const PIVOT_HEAD = { r: 53, c: 74 };          // 脖子（支點）
const PIVOT_POMPOM = { r: 7, c: 93 };         // 毛球接帽子的地方
const PIVOT_EAR = { r: 13, c: 63 };           // 左耳根

// 部位：1 身體（不動）、2 毛球、3 左耳、4 頭
const BODY = 1, POMPOM = 2, EAR = 3, HEAD = 4;
const PART = ART.map((line, r) => line.split("").map((_, c) => {
    if (inBox(r, c, 0, 6, 84, 104)) return POMPOM;
    if (inBox(r, c, 5, 12, 33, 62) || inBox(r, c, 13, 13, 33, 60)) return EAR;
    if (isHead(r, c)) return HEAD;
    return BODY;
}));

// 取樣時誰在前面：身體（含禮物、手）擋在臉前面
const ORDER = [BODY, POMPOM, EAR, HEAD];

// 字的「濃淡」，用來判斷細線（. : - 這類）
const LIGHT = new Set([".", ":", "-", "'", "`", ",", "="]);

// 邊緣字形：3 欄 × 5 列，x 代表有墨
const GLYPHS = Object.entries({
    "|":  [".x.", ".x.", ".x.", ".x.", ".x."],
    "-":  ["...", "...", "xxx", "...", "..."],
    "/":  ["..x", "..x", ".x.", "x..", "x.."],
    "\\": ["x..", "x..", ".x.", "..x", "..x"],
    "_":  ["...", "...", "...", "...", "xxx"],
    "=":  ["...", "xxx", "...", "xxx", "..."],
    "(":  ["..x", ".x.", ".x.", ".x.", "..x"],
    ")":  ["x..", ".x.", ".x.", ".x.", "x.."],
    "+":  ["...", ".x.", "xxx", ".x.", "..."],
    "*":  [".x.", "xxx", "xxx", "xxx", ".x."],
    "^":  [".x.", "x.x", "...", "...", "..."],
    "'":  [".x.", ".x.", "...", "...", "..."],
    ".":  ["...", "...", "...", ".x.", ".x."],
    "#":  ["xxx", "xxx", "xxx", "xxx", "xxx"]
}).map(([ch, rows]) => ({ ch, mask: rows.join("").split("").map(v => v === "x") }));

function matchGlyph(mask) {
    let best = null, bestD = Infinity;
    for (const gl of GLYPHS) {
        let d = 0;
        for (let i = 0; i < mask.length; i++) if (mask[i] !== gl.mask[i]) d++;
        if (d < bestD) { bestD = d; best = gl.ch; }
    }
    return best;
}

// 繞 (pr, pc) 旋轉 deg 度後的「逆變換」
function rotation(pivot, deg) {
    const a = -deg * Math.PI / 180;
    return { px: pivot.c * ASPECT, py: pivot.r, cos: Math.cos(a), sin: Math.sin(a) };
}

function unrotate(rot, x, y) {
    const dx = x - rot.px, dy = y - rot.py;
    return [rot.px + dx * rot.cos - dy * rot.sin, rot.py + dx * rot.sin + dy * rot.cos];
}

// 原圖攤平成陣列，加快取樣
const ART_N = ART.length;
const FLAT_PART = new Uint8Array(ART_N * ART_W);
for (let r = 0; r < ART_N; r++)
    for (let c = 0; c < ART_W; c++) FLAT_PART[r * ART_W + c] = PART[r][c];

// 每格有沒有字（0/1），一般與眨眼兩版
const flatInk = a => {
    const ink = new Uint8Array(ART_N * ART_W);
    for (let r = 0; r < ART_N; r++)
        for (let c = 0; c < ART_W; c++) ink[r * ART_W + c] = a[r][c] !== " " ? 1 : 0;
    return ink;
};
const INK = flatInk(ART), INK_BLINK = flatInk(ART_BLINK), INK_HAPPY = flatInk(ART_HAPPY);

// 被蝴蝶結擋住、原圖沒畫出來的左臉輪廓。
// 頭往左上歪時臉會抬起來，這段才露出來補上空缺；平常被身體擋住看不到。
const HIDDEN_FACE = [
    [37, 40, "-*"], [38, 41, "*+"], [39, 42, "**"], [40, 43, "**"],
    [41, 44, "**"], [42, 45, "*-"], [43, 47, "**"], [44, 49, "*-"]
];
const NCELLS = ART_N * ART_W;
const HIDDEN = new Array(NCELLS).fill(null);
for (const [r, c, str] of HIDDEN_FACE)
    for (let i = 0; i < str.length; i++) HIDDEN[r * ART_W + c + i] = str[i];

// 開心時的臉紅：眼睛斜下方各一小撮粉紅色斜線（跟著頭轉）
const BLUSH_SPOTS = [
    [33, 46, "////"],            // 左臉頰（左眼的左邊；再低會被蝴蝶結擋住）
    [41, 90, "////"]             // 右臉頰（右眼的右下方）
];

const HEAD_ROWS = [-10, 58];       // 會動的部位可能出現的範圍（原圖座標）
const HEAD_COLS = [8, ART_W + 10];
const HEAD_FADE = [47, 56];      // 這幾行之間，頭的角度從全部漸變到 0

function drawPochacco(g, s) {
    const art = s.happy ? ART_HAPPY : s.blink ? ART_BLINK : ART;
    const ink = s.happy ? INK_HAPPY : s.blink ? INK_BLINK : INK;
    const pom = rotation(PIVOT_POMPOM, s.pompom);
    const ear = rotation(PIVOT_EAR, s.ear);

    // 頭的角度：下巴附近（接身體的地方）慢慢減到 0，才不會跟身體斷開
    const headRot = [];
    for (let r = HEAD_ROWS[0]; r < HEAD_ROWS[1]; r++) {
        const w = Math.min(1, Math.max(0, (HEAD_FADE[1] - r) / (HEAD_FADE[1] - HEAD_FADE[0])));
        headRot.push(rotation(PIVOT_HEAD, s.head * w));
    }
    let head = headRot[0];

    // 1. 身體不動，直接畫（也擋在臉前面）
    for (let r = 0; r < ART_N; r++)
        for (let c = 0; c < ART_W; c++)
            if (PART[r][c] === BODY && art[r][c] !== " ")
                put(g, c + ART_X, r + ART_Y, art[r][c], ART_COLORS[r][c]);

    // 某個取樣點反推回原圖，落在哪一格（-1 = 沒有字）
    function sample(x, y) {
        // 先逆轉頭
        let dx = x - head.px, dy = y - head.py;
        const hx = head.px + dx * head.cos - dy * head.sin;
        const hy = head.py + dx * head.sin + dy * head.cos;

        for (let k = 0; k < 3; k++) {
            let px = hx, py = hy, part = HEAD;
            if (k === 0) {           // 毛球
                part = POMPOM;
                dx = hx - pom.px; dy = hy - pom.py;
                px = pom.px + dx * pom.cos - dy * pom.sin;
                py = pom.py + dx * pom.sin + dy * pom.cos;
            } else if (k === 1) {    // 左耳
                part = EAR;
                dx = hx - ear.px; dy = hy - ear.py;
                px = ear.px + dx * ear.cos - dy * ear.sin;
                py = ear.py + dx * ear.sin + dy * ear.cos;
            }
            const r = Math.floor(py), c = Math.floor(px / ASPECT);
            if (r < 0 || r >= ART_N || c < 0 || c >= ART_W) continue;
            const i = r * ART_W + c;
            if (FLAT_PART[i] !== part || ink[i] === 0) continue;
            return i;
        }
        // 藏在蝴蝶結後面的臉部輪廓（跟著頭轉）
        const r = Math.floor(hy), c = Math.floor(hx / ASPECT);
        if (r >= 0 && r < ART_N && c >= 0 && c < ART_W) {
            const i = r * ART_W + c;
            if (HIDDEN[i]) return NCELLS + i;
        }
        return -1;
    }

    const total = SX * SY;
    const hits = new Int32Array(total);
    const mask = new Array(total);

    for (let r = HEAD_ROWS[0]; r < HEAD_ROWS[1]; r++) {
        head = headRot[r - HEAD_ROWS[0]];
        for (let c = HEAD_COLS[0]; c < HEAD_COLS[1]; c++) {
            const gx = c + ART_X, gy = r + ART_Y;
            if (gy < 0 || gy >= H || gx < 0 || gx >= W) continue;
            // 身體已經在這格了（身體在前面）
            if (r >= 0 && r < ART_N && c < ART_W && FLAT_PART[r * ART_W + c] === BODY && ink[r * ART_W + c]) continue;

            let n = 0;
            for (let j = 0; j < SY; j++)
                for (let i = 0; i < SX; i++) {
                    const h = sample((c + (i + 0.5) / SX) * ASPECT, r + (j + 0.5) / SY);
                    hits[j * SX + i] = h;
                    mask[j * SX + i] = h >= 0;
                    if (h >= 0) n++;
                }

            // 覆蓋不到四成就留白：線條粗細維持跟原圖差不多，不會變毛
            if (n < total * 0.4) continue;

            // 最多的那個原圖格子
            let best = -1, bestN = 0;
            for (let a = 0; a < total; a++) {
                if (hits[a] < 0) continue;
                let m = 0;
                for (let b = 0; b < total; b++) if (hits[b] === hits[a]) m++;
                if (m > bestN) { bestN = m; best = hits[a]; }
            }
            let ch, color;
            if (best >= NCELLS) {
                ch = HIDDEN[best - NCELLS]; color = C.line;
            } else {
                const br = Math.floor(best / ART_W), bc = best % ART_W;
                ch = art[br][bc]; color = ART_COLORS[br][bc];
            }

            // 只蓋到一部分的邊緣格：依形狀換字（本來就是細字的保留）
            if (n < total * 0.7 && !LIGHT.has(ch)) ch = matchGlyph(mask);

            put(g, gx, gy, ch, color);
        }
    }

    // 開心時的臉紅：整撮當成一塊，只把中心點轉到新位置，再橫著畫上去
    // （逐字轉的話斜線會被拆成階梯狀）；空白處才畫，不蓋到線條
    if (s.happy) {
        for (const [r, c0, str] of BLUSH_SPOTS) {
            const rot = headRot[r - HEAD_ROWS[0]];
            const x = (c0 + str.length / 2) * ASPECT, y = r + 0.5;
            const dx = x - rot.px, dy = y - rot.py;
            // rot 存的是逆轉，所以正向要把 sin 反過來
            const fx = rot.px + dx * rot.cos + dy * rot.sin;
            const fy = rot.py - dx * rot.sin + dy * rot.cos;
            const gx0 = Math.round(fx / ASPECT - str.length / 2) + ART_X;
            const gy = Math.floor(fy) + ART_Y;
            for (let i = 0; i < str.length; i++) {
                const gx = gx0 + i;
                if (gy >= 0 && gy < H && gx >= 0 && gx < W && g.ch[gy][gx] === " ")
                    put(g, gx, gy, str[i], C.blush);
            }
        }
    }
}


// ---------- 帕恰狗聖誕樹（點領結，帕恰狗會從樹中間擠出來） ----------
// 圖來自 tree-dog.js（由 tools/tree_dog_to_ascii.py 產生），分層（由後往前）：
//   bottom 樹的下半部   earL / earR 耳朵   face 臉   bow 格紋領結（一直掛著）   top 樹頂
// 收起來：樹頂往下降 closedDrop 行，蓋在下半部上，看起來是一棵完整的樹。
// 冒出來（morph 0 → 1）的節奏照 images/pochacco_smooth.gif 排（見 OPEN_BEATS）：
//   停一下 → 樹抖（兩邊有抖動線）→ 探頭 → 縮回去 → 再抖一下 → 整個擠出來 → 耳朵彈開（抖動線）
// 收回去（morph 1 → 0）就是把同一段倒著播，但頭縮進去就停，跳過抖和探頭（見 step），葉子也在同樣的時間點掉。
// 頭露出來的時候會眨眼（faceBlink 層，見下面）。
const TREE_DOG_PALETTE = {
    o: C.line,           // 輪廓（臉、蝴蝶結、毛球旁邊）
    L: C.treeEdge,       // 樹葉的輪廓
    E: "#b7aab2",        // 耳朵的輪廓
    R: "#ff8a8f", Y: "#ffe9a0", P: "#ffc2d6",
    g: C.treeA, G: C.treeB,
    e: "#6f6670",        // 耳朵
    r: C.berry,
    y: C.star,
    p: C.blush,
    w: C.line, c: C.line
};
const splitLines = s => s.replace(/^\n/, "").replace(/\n$/, "").split("\n");
const TREE_LAYERS = {};
for (const name of ["bottom", "earL", "earR", "face", "bow", "top"])
    TREE_LAYERS[name] = { ch: splitLines(TREE_DOG[name].text), col: splitLines(TREE_DOG[name].color) };

// 鼻子改成用 * 畫的圓鼻子（原圖轉出來是 .|/\| 那種線條）。
// 要在 faceBlink、faceHappy 複製 face 層之前改，三種表情的鼻子才會一樣。
// 兩隻眼睛在 face 層的位置（第 36～38 行）
const TREE_EYES = { rows: [36, 38], mid: 37, cols: [[22, 25], [40, 43]] };
const TREE_BLUSH_ROW = 40;          // 臉紅留哪一行
const TREE_NOSE = { row: 38, col: 30, lines: [" *** ", "*****", " *** "] };
// 兩隻眼睛畫成一樣：原圖轉出來左右不對稱（左眼是 .|| / ###) / \##），兩隻都用原圖右眼的樣子
const TREE_EYE = [" -- ", "|##|", "(##'"];
{
    const ch = TREE_LAYERS.face.ch, col = TREE_LAYERS.face.col;
    TREE_NOSE.lines.forEach((line, i) => {
        const r = TREE_NOSE.row + i, c = TREE_NOSE.col;
        ch[r] = ch[r].slice(0, c) + line + ch[r].slice(c + line.length);
        // 空白的地方是白色的臉（x），有字的地方用輪廓色（o）
        col[r] = col[r].slice(0, c) + [...line].map(k => k === " " ? "x" : "o").join("") + col[r].slice(c + line.length);
    });
    for (const [c0] of TREE_EYES.cols)
        TREE_EYE.forEach((line, i) => {
            const r = TREE_EYES.rows[0] + i;
            ch[r] = ch[r].slice(0, c0) + line + ch[r].slice(c0 + line.length);
            col[r] = col[r].slice(0, c0) + [...line].map(k => k === " " ? "x" : "o").join("") + col[r].slice(c0 + line.length);
        });
    // 臉紅只留一行：原圖第 39、40 行都有，擦掉第 39 行（第 40 行左右都是 4 格，比較對稱）
    const r = TREE_BLUSH_ROW - 1;
    ch[r] = [...ch[r]].map((k, i) => col[r][i] === "p" ? " " : k).join("");
    col[r] = [...col[r]].map(k => k === "p" ? "x" : k).join("");
}

// 閉眼的臉：把 face 層兩隻眼睛（第 36～38 行）擦成白色，中間那行畫一條線
TREE_LAYERS.faceBlink = (() => {
    const ch = TREE_LAYERS.face.ch.map(r => r.split(""));
    const col = TREE_LAYERS.face.col.map(r => r.split(""));
    for (let r = TREE_EYES.rows[0]; r <= TREE_EYES.rows[1]; r++)
        for (const [c0, c1] of TREE_EYES.cols)
            for (let c = c0; c <= c1; c++) {
                ch[r][c] = r === TREE_EYES.mid ? "-" : " ";
                col[r][c] = r === TREE_EYES.mid ? "o" : "x";
            }
    return { ch: ch.map(r => r.join("")), col: col.map(r => r.join("")) };
})();

// 開心的臉（點樹裡的帕恰狗）：跟大隻的一樣，眼睛變成開口朝下的弧形（∩），臉頰的 oooo 變成 ////
const TREE_EYE_HAPPY = ["    ", " __ ", "/  \\"];
TREE_LAYERS.faceHappy = (() => {
    const ch = TREE_LAYERS.face.ch.map(r => r.split(""));
    const col = TREE_LAYERS.face.col.map(r => r.split(""));
    for (let r = TREE_EYES.rows[0]; r <= TREE_EYES.rows[1]; r++)
        for (const [c0, c1] of TREE_EYES.cols)
            for (let c = c0; c <= c1; c++) {
                const k = TREE_EYE_HAPPY[r - TREE_EYES.rows[0]][c - c0];
                ch[r][c] = k === " " ? " " : k;
                col[r][c] = k === " " ? "x" : "o";
            }
    for (let r = TREE_BLUSH_ROW; r <= TREE_BLUSH_ROW; r++)      // 只改臉頰，頭頂那顆粉紅色的不動
        for (let c = 0; c < ch[r].length; c++)
            if (col[r][c] === "p") ch[r][c] = "/";
    return { ch: ch.map(r => r.join("")), col: col.map(r => r.join("")) };
})();

const TREE_X = TREE.cx - Math.floor(TREE_DOG.cols / 2);        // 圖的左上角
const TREE_Y = TREE.bottom - TREE_DOG.rows + 1;

// 從哪一行開始揭開：最上面幾行被樹頂的裙襬擋住，揭開也看不到，直接跳過
const REVEAL_FROM = (() => {
    const t = TREE_LAYERS.top.col;
    for (let r = TREE_DOG.pochTop; r <= TREE_DOG.pochBottom; r++)
        for (const name of ["earL", "earR", "face"]) {
            const p = TREE_LAYERS[name].col[r];
            for (let c = 0; c < p.length; c++)
                if (p[c] !== "." && t[r][c] === ".") return r;
        }
    return TREE_DOG.pochTop;
})();
const REVEAL_ROWS = TREE_DOG.pochBottom - REVEAL_FROM + 1;     // 一共要揭開幾行

const EAR_TUCK = 9;              // 耳朵縮在頭後面時往內收幾欄

// 畫一層：平移 (dx, dy)；圖的第 lastRow 行以下不畫
// mask：有給的話，畫到的格子記成 mark（1 = 樹裡的帕恰狗，0 = 樹，後畫的蓋掉先畫的）
function drawTreeLayer(g, name, dx, dy, lastRow = Infinity, mask = null, mark = 0) {
    const { ch, col } = TREE_LAYERS[name];
    for (let r = 0; r < ch.length && r <= lastRow; r++) {
        const y = TREE_Y + r + dy;
        for (let c = 0; c < ch[r].length; c++) {
            const key = col[r][c];
            if (key === ".") continue;
            // x = 臉、白色蝴蝶結這些「白色」的地方：不畫字，但要蓋掉後面
            put(g, TREE_X + c + dx, y, key === "x" ? " " : ch[r][c], TREE_DOG_PALETTE[key] || C.line);
            const x = TREE_X + c + dx;
            if (mask && x >= 0 && x < W && y >= 0 && y < H) mask[y * W + x] = mark;
        }
    }
}

const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = u => u * u * (3 - 2 * u);                       // 慢 → 快 → 慢
const easeOutBack = (u, k = 1.7) => 1 + (k + 1) * Math.pow(u - 1, 3) + k * Math.pow(u - 1, 2);

// 冒出來的每一拍「在第幾秒結束」（照 GIF 的節奏，最後一拍的時間 = MOTION.openTime）
const OPEN_BEATS = {
    still: 0.25,     // 停一下
    wiggle: 1.05,    // 樹左右抖，兩邊有抖動線
    peek: 1.4,       // 探頭：頭頂和眼睛露出來
    hold: 1.85,      // 停在探頭的樣子
    duck: 2.15,      // 縮回去
    wiggle2: 2.75,   // 再抖一次
    rise: 3.35,      // 整個擠出來
    pop: 3.9         // 耳朵彈開，兩邊有抖動線
};
const PEEK = 0.45;   // 探頭時露出幾成

// 照 OPEN_BEATS 排的節奏（收回去時 morph 往回走，就是倒著播）
function openPose(state) {
    const s = state.morph * MOTION.openTime, B = OPEN_BEATS;
    const seg = (a, b) => clamp01((s - a) / (b - a));
    let rise;
    if (s < B.wiggle) rise = 0;
    else if (s < B.peek) rise = PEEK * (1 - Math.pow(1 - seg(B.wiggle, B.peek), 2));
    else if (s < B.hold) rise = PEEK;
    else if (s < B.duck) rise = PEEK * (1 - smooth(seg(B.hold, B.duck)));
    else if (s < B.wiggle2) rise = 0;
    else rise = smooth(seg(B.wiggle2, B.rise));

    const shaking = (s >= B.still && s < B.wiggle) || (s >= B.duck + 0.1 && s < B.wiggle2);
    const pop = seg(B.rise, B.pop);
    const lines = shaking ? "shake" : pop > 0 && pop < 1 ? "pop" : null;
    return { rise, shaking, pop, lines };
}

// 依 morph 算出這一幀每一層的位置
function treePose(state) {
    let { rise, shaking, pop, lines } = openPose(state);

    // 樹收著、沒在動的時候，每隔幾秒自己抖一下（跟冒出來前的抖法一樣，兩邊有抖動線）
    if (!state.treeDog && state.morph === 0) {
        const p = (state.t - MOTION.treeWiggleOffset) % MOTION.treeWiggleEvery;
        if (state.t >= MOTION.treeWiggleOffset && p < MOTION.treeWiggleLength) {
            shaking = true;
            lines = "shake";
        }
    }

    const shown = Math.min(REVEAL_ROWS, Math.floor(rise * REVEAL_ROWS + 1e-6));
    let topDy = Math.round(TREE_DOG.closedDrop * (1 - shown / REVEAL_ROWS));
    let topDx = 0;

    // 用力：樹頂左右抖、偶爾被頂起一格
    if (shaking) {
        const k = Math.floor(state.t * 16);
        topDx = [0, 1, 0, -1][k % 4];
        if (k % 3 === 0) topDy -= 1;
    }
    // 彈開：耳朵從頭後面甩出來，樹頂被撞得跳一下
    const earTuck = Math.round(EAR_TUCK * (1 - easeOutBack(pop)));
    if (pop > 0 && pop < 1) topDy -= Math.round(Math.sin(pop * Math.PI) * 1.4);

    return { shown, topDx, topDy, earTuck, lines };
}

function drawTreeArea(g, state) {
    const { shown, topDx, topDy, earTuck, lines } = treePose(state);
    const last = REVEAL_FROM + shown - 1;      // 帕恰狗露出來到第幾行

    // 哪些格子是樹裡的帕恰狗（臉和耳朵），點那裡會開心；被領結、樹頂蓋住的地方不算
    const mask = state.treeDogMask || (state.treeDogMask = new Uint8Array(W * H));
    mask.fill(0);
    drawTreeLayer(g, "bottom", 0, 0);
    if (shown > 0) {
        // 耳朵在臉的後面：縮起來時大部分被臉擋住，只露出一點邊
        drawTreeLayer(g, "earL", earTuck, topDy, last, mask, 1);
        drawTreeLayer(g, "earR", -earTuck, topDy, last, mask, 1);
        const blink = ((state.t + MOTION.treeBlinkOffset) % MOTION.blinkEvery) < MOTION.blinkLength;
        const face = state.treeExcited > 0 ? "faceHappy" : blink ? "faceBlink" : "face";
        drawTreeLayer(g, face, 0, topDy, last, mask, 1);
    }
    drawTreeLayer(g, "bow", 0, 0, Infinity, mask, 0);
    drawTreeLayer(g, "top", topDx, topDy, Infinity, mask, 0);

    // 樹佔的範圍（雪不會飄進去）：每行最左到最右
    g.treeSpans = new Array(H).fill(null);
    for (let y = TREE_Y; y <= TREE.bottom; y++) {
        let a = -1, b = -1;
        for (let x = TREE_X - 2; x < Math.min(W, TREE_X + TREE_DOG.cols + 2); x++)
            if (g.ch[y][x] !== " ") { if (a < 0) a = x; b = x; }
        if (a >= 0) g.treeSpans[y] = [a, b];
    }
    // 點得到聖誕樹的範圍：跟上面一樣，但樹頂會往上彈一點，所以多看上面幾行（這時還沒畫雪，不會算到雪）
    state.treeHit = new Array(H).fill(null);
    for (let y = Math.max(0, TREE_Y - 4); y <= TREE.bottom; y++) {
        let a = -1, b = -1;
        for (let x = TREE_X - 2; x < Math.min(W, TREE_X + TREE_DOG.cols + 2); x++)
            if (g.ch[y][x] !== " ") { if (a < 0) a = x; b = x; }
        if (a >= 0) state.treeHit[y] = [a, b];
    }
    if (lines) drawMotionLines(g, lines === "shake" ? SEAM_Y - 1 : EAR_ROW + topDy, state.t);
    drawGifts(g);
}

// 樹兩邊的抖動線（GIF 裡的「( )」）：以第 y 行為中心畫兩道弧，一閃一閃往外跳
const ARC_L = ["/", "|", "\\"], ARC_R = ["\\", "|", "/"];
function drawMotionLines(g, y, t) {
    const span = g.treeSpans[y];
    if (!span) return;
    const gap = 2 + (Math.floor(t * 10) % 2);          // 跟樹之間空 2 或 3 格，看起來在抖
    for (let i = 0; i < 3; i++) {
        const row = y - 1 + i;
        if (row < 0 || row >= H) continue;
        const outer = i === 1 ? 0 : 1;                   // 上下兩格往內收一點，形成弧
        const xl = span[0] - gap + outer, xr = span[1] + gap - outer;
        if (xl >= 0 && g.ch[row][xl] === " ") put(g, xl, row, ARC_L[i], C.line);
        if (xr < W && g.ch[row][xr] === " ") put(g, xr, row, ARC_R[i], C.line);
    }
}

// ---------- 飛出來的葉子 ----------
const LEAF_CHARS = "*'`,.^";
const LEAF_COLORS = [C.treeA, C.treeB, C.treeEdge];

// 從 (x, y) 噴出 n 片葉子，dir = -1 往左、1 往右
function spawnLeaves(state, x, y, n, dir) {
    for (let i = 0; i < n; i++) {
        state.leaves.push({
            x, y: y + (Math.random() - 0.5) * 2,
            vx: dir * (6 + Math.random() * 12),
            vy: -(3 + Math.random() * 7),
            life: 0.6 + Math.random() * 0.5,
            ch: LEAF_CHARS[Math.floor(Math.random() * LEAF_CHARS.length)],
            color: LEAF_COLORS[Math.floor(Math.random() * LEAF_COLORS.length)]
        });
    }
}

// 樹頂和下半部接縫的那一行（收起來時），葉子從這裡掉出來
const SEAM_Y = TREE_Y + REVEAL_FROM + TREE_DOG.closedDrop;
// 耳朵彈開的高度
const EAR_ROW = TREE_Y + TREE_DOG.pochTop + 6;

function stepLeaves(state, dt) {
    for (const f of state.leaves) {
        f.vy += 22 * dt;                 // 重力
        f.vx *= 1 - 1.5 * dt;            // 空氣阻力
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.life -= dt;
    }
    state.leaves = state.leaves.filter(f => f.life > 0 && f.y < 80);
}

function drawLeaves(g, leaves) {
    for (const f of leaves) {
        const x = Math.round(f.x), y = Math.round(f.y);
        if (x >= 0 && x < W && y >= 0 && y < 80 && g.ch[y][x] === " ") put(g, x, y, f.ch, f.color);
    }
}

// ---------- 點擊範圍 ----------
// 格紋領結（一直在同一個位置；旁邊差一格也算，比較好點）
const BOW_COL = TREE_LAYERS.bow.col;
function hitBow(x, y) {
    const r0 = y - TREE_Y, c0 = x - TREE_X;
    for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) {
            const row = BOW_COL[r0 + dr];
            if (row && row[c0 + dc] && row[c0 + dc] !== ".") return true;
        }
    return false;
}

// 點到的格子是不是聖誕樹（樹上任何地方都算，每行最左到最右，左右各多抓一格）
function hitTree(state, x, y) {
    const span = state.treeHit && state.treeHit[y];
    return !!span && x >= span[0] - 1 && x <= span[1] + 1;
}

// 點到的格子是不是樹裡帕恰狗的臉或耳朵（要整隻冒出來之後才算，冒出來的途中點了還是收回／展開）
function hitTreeDog(state, x, y) {
    if (!state.treeDog || state.morph < 1 || !state.treeDogMask) return false;
    return x >= 0 && x < W && y >= 0 && y < H && state.treeDogMask[y * W + x] === 1;
}

// 點到的格子是不是戴聖誕帽的帕恰狗的臉（帽沿以下、下巴以上的橢圓；頭會左右歪，所以抓寬一點）
const FACE = { cx: 55, cy: 39, rx: 36, ry: 15 };
function hitFace(x, y) {
    if (y >= 42 && x < 33) return false;      // 左下角是抱著的禮物，不算臉
    const u = (x - FACE.cx) / FACE.rx, v = (y - FACE.cy) / FACE.ry;
    return u * u + v * v <= 1;
}

function toggleTreeDog(state) {
    state.treeDog = !state.treeDog;
    state.treeExcited = 0;              // 收回去就不笑了
}

// ---------- 雪 ----------
// 雪花撒在第 x0 欄起、寬 w 欄的範圍（預設是主畫面），數量照寬度比例
function makeSnow(rand = Math.random, x0 = 0, w = W) {
    const flakes = [];
    const n = Math.round(MOTION.snowCount * w / W);
    for (let i = 0; i < n; i++) {
        const far = rand() < 0.55;
        flakes.push({
            x: x0 + rand() * w,
            y: rand() * H,
            vy: far ? 1.5 + rand() * 1.5 : 3 + rand() * 3,
            drift: rand() * Math.PI * 2,
            far,
            ch: far ? (rand() < 0.7 ? "." : "'") : "*+.*"[Math.floor(rand() * 4)]
        });
    }
    return flakes;
}

function stepSnow(flakes, dt, t, x0 = 0, w = W) {
    for (const f of flakes) {
        f.y += f.vy * dt;
        f.x += Math.sin(t * 0.8 + f.drift) * (f.far ? 0.6 : 1.2) * dt;
        if (f.y >= 80) { f.y -= 80; f.x = x0 + Math.random() * w; }
        f.x = x0 + mod(f.x - x0, w);
    }
}

// 邊條上的雪：沒有帕恰狗和樹，空的格子就畫
function drawSideSnow(g, flakes) {
    for (const f of flakes) {
        const x = Math.floor(f.x), y = Math.floor(f.y), xx = x - g.ox;
        if (y < 0 || y >= H || xx < 0 || xx >= g.w || g.ch[y][xx] !== " ") continue;
        put(g, x, y, f.ch, f.far ? C.snowFar : C.snow);
    }
}

// 寬螢幕時左右各多畫 pad 欄（只有燈串、雪地、雪），讓線一路接到視窗邊
function setPad(state, pad) {
    pad = Math.max(0, Math.floor(pad));
    if (pad === state.pad) return;
    state.pad = pad;
    state.sideSnow = pad ? { L: makeSnow(Math.random, -pad, pad), R: makeSnow(Math.random, W, pad) } : null;
}

// 每一行「有東西」的範圍，雪不會飄進帕恰狗和樹裡面
function blockedSpans(g) {
    const spans = [];
    for (let y = 0; y < H; y++) {
        let a = -1, b = -1;
        for (let x = 0; x < 119; x++) if (g.ch[y][x] !== " ") { if (a < 0) a = x; b = x; }
        spans.push([a, b]);
    }
    return spans;
}

function drawSnow(g, flakes) {
    const spans = blockedSpans(g);
    for (const f of flakes) {
        const x = Math.floor(f.x), y = Math.floor(f.y);
        if (y < 0 || y >= H || g.ch[y][x] !== " ") continue;
        if (y >= ART_Y && x >= spans[y][0] && x <= spans[y][1]) continue;
        const ts = g.treeSpans && g.treeSpans[y];
        if (ts && x >= ts[0] && x <= ts[1]) continue;
        put(g, x, y, f.ch, f.far ? C.snowFar : C.snow);
    }
}

// ---------- 狀態與每一幀 ----------
function makeState() {
    return { t: 0, phase: 0, amp: MOTION.swayDeg, excited: 0, treeExcited: 0,
             treeDog: false, morph: 0, leaves: [], flakes: makeSnow(),
             pad: 0, sideSnow: null };
}

function step(state, dt, reduced = false) {
    state.t += dt;
    state.excited = Math.max(0, state.excited - dt);
    state.treeExcited = Math.max(0, state.treeExcited - dt);
    const target = reduced ? 0 : MOTION.swayDeg;
    state.phase += dt * Math.PI * 2 / MOTION.swayPeriod;
    state.amp += (target - state.amp) * Math.min(1, dt * 3);

    // 樹的變身進度往目標移動
    const goal = state.treeDog ? 1 : 0;
    const before = state.morph;
    const speed = reduced ? Infinity : 1 / MOTION.openTime;
    state.morph += Math.max(-speed * dt, Math.min(speed * dt, goal - before));
    // 收回去不要抖、不要探頭：頭一縮進樹裡（倒退到「整個擠出來」那一拍的開頭），
    // 就直接跳到最前面「停一下」結束的地方，中間的抖、探頭、停、縮回去都跳過。
    // （點開到一半還在抖或探頭時收回去，還是照樣倒著播）
    const riseStart = OPEN_BEATS.wiggle2 / MOTION.openTime;
    if (goal === 0 && before >= riseStart && state.morph < riseStart)
        state.morph = (OPEN_BEATS.still - 0.01) / MOTION.openTime;

    // 葉子：開始抖、縮回去、耳朵彈開的瞬間（收回去時倒著經過同樣的點，也會掉）
    if (!reduced) {
        const crossed = v => (before < v) !== (state.morph < v);
        const seamL = TREE_X + 14, seamR = TREE_X + TREE_DOG.cols - 14;
        const at = sec => sec / MOTION.openTime;       // 冒出來第幾秒 → morph
        const seamLeaves = n => {
            spawnLeaves(state, seamL, SEAM_Y, n, -1);
            spawnLeaves(state, seamR, SEAM_Y, n, 1);
        };
        if (crossed(at(OPEN_BEATS.still + 0.05))) seamLeaves(4);   // 開始抖（收回去：樹頂落回去）
        if (crossed(at(OPEN_BEATS.duck))) seamLeaves(2);           // 縮回去
        if (crossed(at(OPEN_BEATS.rise + 0.08))) {
            spawnLeaves(state, TREE_X + 2, EAR_ROW, 7, -1);
            spawnLeaves(state, TREE_X + TREE_DOG.cols - 2, EAR_ROW, 7, 1);
        }
    }
    stepLeaves(state, dt);

    const snowDt = reduced ? dt * 0.3 : dt;
    stepSnow(state.flakes, snowDt, state.t);
    if (state.sideSnow) {
        stepSnow(state.sideSnow.L, snowDt, state.t, -state.pad, state.pad);
        stepSnow(state.sideSnow.R, snowDt, state.t, W, state.pad);
    }
}

function frameInfo(state) {
    const t = state.t;
    const earT = t % MOTION.earEvery;
    const q = d => Math.round(d / MOTION.angleStep) * MOTION.angleStep;
    return {
        // 正的角度 = 順時針（往右歪）
        head: state.fixedTilt ?? q(state.amp * Math.sin(state.phase)),
        pompom: q((state.amp / MOTION.swayDeg) * MOTION.pompomDeg
                  * Math.sin(state.phase - MOTION.pompomLag)),
        ear: earT < MOTION.earLength
             ? q(MOTION.earDeg * Math.sin(earT * 25) * (1 - earT / MOTION.earLength))
             : 0,
        happy: state.excited > 0,
        blink: (t % MOTION.blinkEvery) < MOTION.blinkLength
    };
}

function buildFrame(state) {
    const g = makeGrid();
    const t = state.t;
    drawGarland(g, t);
    drawTreeArea(g, state);
    drawGround(g, t);
    drawPochacco(g, frameInfo(state));
    drawLeaves(g, state.leaves);
    // 開心時說的「Woof! Merry Christmas!」在 index.html 用 ASCII 對話框顯示（跟「點帕恰狗的臉~」同一個框）
    drawSnow(g, state.flakes);

    // 寬螢幕的左右邊條
    if (state.pad > 0) {
        const p = state.pad;
        g.left = makeGrid(p, -p);
        g.right = makeGrid(p, W);
        for (const [side, flakes] of [[g.left, state.sideSnow.L], [g.right, state.sideSnow.R]]) {
            drawGarland(side, t);
            drawGround(side, t);
            drawSideSnow(side, flakes);
        }
    }
    return g;
}

// 轉成 HTML（同顏色的字元合併成一個 span）
// 有左右邊條的話一起接起來：左邊條 + 主畫面 + 右邊條
function toHTML(g) {
    const esc = ch => ch === "<" ? "&lt;" : ch === ">" ? "&gt;" : ch === "&" ? "&amp;" : ch;
    const parts = [g.left, g, g.right].filter(Boolean);
    let out = "";
    for (let y = 0; y < H; y++) {
        for (const p of parts) {
            const rowCh = p.ch[y], rowCol = p.col[y];
            let x = 0;
            while (x < p.w) {
                const color = rowCh[x] === " " ? null : rowCol[x];
                let run = "";
                while (x < p.w && (rowCh[x] === " " ? null : rowCol[x]) === color) {
                    run += esc(rowCh[x]);
                    x++;
                }
                out += color ? `<span style="color:${color}">${run}</span>` : run;
            }
        }
        out += "\n";
    }
    return out;
}

function toText(g) {
    return g.ch.map(r => r.join("").trimEnd()).join("\n");
}

if (typeof module !== "undefined") {
    module.exports = { makeState, step, buildFrame, toText, toHTML, hitBow, hitTree, hitTreeDog, hitFace, toggleTreeDog, setPad, W, H, MOTION };
}
