// 背景音樂：用瀏覽器內建的 Web Audio 即時合成《Jingle Bells》副歌（1857 年的歌，已是公共財），
// 音色做成音樂盒：主旋律是很快衰減的三角波 + 高八度的正弦波（像鐵片的泛音），低音是柔和的正弦波。
// 音樂預設開啟：網頁一打開就 Music.play()。但瀏覽器規定使用者沒點過畫面前不能出聲音，
// 這時聲音會先卡住，等 index.html 在第一次點擊／按鍵時呼叫 Music.unlock() 才真的響起來。

const Music = (() => {
    const BEAT = 0.36;           // 一拍幾秒
    const VOLUME = 0.22;         // 總音量
    const LOOP_REST = 2;         // 唱完一輪後停幾拍再重來

    // 音名 → 頻率
    const SEMI = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
    function freq(name) {
        const oct = Number(name.slice(-1));
        return 440 * Math.pow(2, (SEMI[name[0]] + (oct - 4) * 12) / 12);
    }

    // [音, 拍數]
    const HOOK = [
        ["E5", 1], ["E5", 1], ["E5", 2],
        ["E5", 1], ["E5", 1], ["E5", 2],
        ["E5", 1], ["G5", 1], ["C5", 1.5], ["D5", 0.5],
        ["E5", 4],
        ["F5", 1], ["F5", 1], ["F5", 1.5], ["F5", 0.5],
        ["F5", 1], ["E5", 1], ["E5", 1], ["E5", 0.5], ["E5", 0.5],
    ];
    const MELODY = [
        ...HOOK,
        ["E5", 1], ["D5", 1], ["D5", 1], ["E5", 1],
        ["D5", 2], ["G5", 2],
        ...HOOK,
        ["G5", 1], ["G5", 1], ["F5", 1], ["D5", 1],
        ["C5", 4],
    ];
    // 每小節（4 拍）一個低音，一小節彈兩下
    const BASS = ["C3", "C3", "C3", "C3", "F3", "C3", "D3", "G3",
                  "C3", "C3", "C3", "C3", "F3", "C3", "G3", "C3"];

    // 把整首排成 [開始拍, 音, 拍數, 是不是低音]
    const NOTES = [];
    let t = 0;
    for (const [n, d] of MELODY) { NOTES.push([t, n, d, false]); t += d; }
    BASS.forEach((n, i) => {
        NOTES.push([i * 4, n, 2, true]);
        NOTES.push([i * 4 + 2, n, 2, true]);
    });
    NOTES.sort((a, b) => a[0] - b[0]);
    const LOOP_BEATS = t + LOOP_REST;

    let ctx = null, master = null, timer = null;
    let on = false;
    let loopStart = 0;       // 這一輪第 0 拍在 ctx 時間軸上的秒數
    let idx = 0;             // 下一個要排的音

    function tone(f, when, dur, bass) {
        const g = ctx.createGain();
        g.connect(master);
        const peak = bass ? 0.35 : 0.5;
        const decay = bass ? dur * 0.9 : Math.min(1.2, dur * 1.6);
        g.gain.setValueAtTime(0.0001, when);
        g.gain.exponentialRampToValueAtTime(peak, when + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, when + decay);

        const parts = bass ? [["sine", 1, 1]] : [["triangle", 1, 1], ["sine", 2, 0.35], ["sine", 3, 0.08]];
        for (const [type, mult, amp] of parts) {
            const o = ctx.createOscillator();
            o.type = type;
            o.frequency.value = f * mult;
            const pg = ctx.createGain();
            pg.gain.value = amp;
            o.connect(pg).connect(g);
            o.start(when);
            o.stop(when + decay + 0.05);
        }
    }

    // 每 0.1 秒把接下來 0.4 秒內要響的音先排好，這樣節拍不會因為畫面卡頓而亂掉
    function schedule() {
        const ahead = ctx.currentTime + 0.4;
        if (idx < NOTES.length && loopStart + NOTES[idx][0] * BEAT < ctx.currentTime - 1) {
            // 分頁切走太久，排程落後太多：從下一拍重新開始
            loopStart = ctx.currentTime + 0.1;
            idx = 0;
        }
        while (true) {
            if (idx >= NOTES.length) {
                loopStart += LOOP_BEATS * BEAT;
                idx = 0;
            }
            const [beat, n, d, bass] = NOTES[idx];
            const when = loopStart + beat * BEAT;
            if (when > ahead) break;
            if (when >= ctx.currentTime - 0.02) tone(freq(n), when, d * BEAT, bass);
            idx++;
        }
    }

    function play() {
        on = true;
        if (!ctx) {
            ctx = new (window.AudioContext || window.webkitAudioContext)();
            master = ctx.createGain();
            master.gain.value = VOLUME;
            master.connect(ctx.destination);
            loopStart = ctx.currentTime + 0.15;
            idx = 0;
        }
        ctx.resume();
        if (!timer) timer = setInterval(schedule, 100);
        schedule();
    }

    function pause() {
        on = false;
        clearInterval(timer);
        timer = null;
        if (ctx) ctx.suspend();
    }

    // 分頁切到背景時先停，切回來再接著放
    document.addEventListener("visibilitychange", () => {
        if (!ctx || !on) return;
        if (document.hidden) { clearInterval(timer); timer = null; ctx.suspend(); }
        else play();
    });

    return {
        get on() { return on; },
        // 真的有聲音（瀏覽器已經允許播放）
        get audible() { return on && ctx !== null && ctx.state === "running"; },
        unlock() { if (on && ctx) ctx.resume(); },
        play, pause,
        toggle() { on ? pause() : play(); return on; },
    };
})();
