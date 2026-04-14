document.addEventListener('DOMContentLoaded', () => {
    const bpmSlider = document.getElementById('bpm-slider');
    const bpmDisplay = document.getElementById('bpm-display');
    const startBtn = document.getElementById('start-btn');
    const modeInputs = document.querySelectorAll('input[name="mode"]');
    
    // UI上の円要素を取得 (左から 4, 3, 2, 1) -> id: circle-0, 1, 2, 3
    const circles = [
        document.getElementById('circle-0'), // 4
        document.getElementById('circle-1'), // 3
        document.getElementById('circle-2'), // 2
        document.getElementById('circle-3')  // 1
    ];

    let isPlaying = false;
    let timerId = null;
    let audioCtx = null;

    // Web Audio API を用いたメトロノームの「ピッ」という音の生成
    function playClickSound() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        // iPhoneなどのブラウザでサスペンド状態になっている場合は復帰
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }

        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        // 電子音的な短いサイン波を設定
        oscillator.type = 'sine';
        oscillator.frequency.value = 800; // 800Hz（少し高めの音が聞き取りやすい）

        // 音の減衰（アタックからのリリース）
        gainNode.gain.setValueAtTime(1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);

        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 0.1);
    }

    // 丸の点灯状態を全てリセット
    function clearCircles() {
        circles.forEach(circle => circle.classList.remove('active'));
    }

    let lastIndex = -1;

    // 次に光る丸のインデックスを決定
    function getNextCircleIndex() {
        // 選択されているモードを取得（"random" または "weighted"）
        const selectedMode = document.querySelector('input[name="mode"]:checked').value;
        let index;

        do {
            if (selectedMode === 'weighted') {
                // 4と3多め設定： 左から 4(index=0), 3(index=1), 2(index=2), 1(index=3)
                // 割合: 40%, 40%, 10%, 10%
                const rand = Math.random() * 100;
                if (rand < 40) {
                    index = 0; // 4
                } else if (rand < 80) {
                    index = 1; // 3
                } else if (rand < 90) {
                    index = 2; // 2
                } else {
                    index = 3; // 1
                }
            } else {
                // 完全ランダム（それぞれ25%）
                index = Math.floor(Math.random() * 4);
            }
        } while (index === lastIndex); // 前回と同じ番号なら引き直す

        lastIndex = index;
        return index;
    }

    // タイマーの発火時に実行される処理
    function tick() {
        // サウンドONの時のみ音を鳴らす
        const soundMode = document.querySelector('input[name="sound"]:checked').value;
        if (soundMode === 'on') {
            playClickSound();
        }
        
        clearCircles();

        const activeIndex = getNextCircleIndex();
        circles[activeIndex].classList.add('active');
    }

    // メトロノームの開始・停止
    function toggleMetronome() {
        if (isPlaying) {
            // 停止処理
            clearInterval(timerId);
            clearCircles();
            isPlaying = false;
            startBtn.textContent = 'START';
            startBtn.classList.remove('playing');
        } else {
            // 開始処理（ユーザーの操作が必要なAudioContextの初期化もここで行う）
            if (!audioCtx) {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }
            
            // iPhone/Safariのオーディオ再生制限を確実に解除するため、極短時間の無音を再生
            const unlockOsc = audioCtx.createOscillator();
            unlockOsc.connect(audioCtx.destination);
            unlockOsc.start(audioCtx.currentTime);
            unlockOsc.stop(audioCtx.currentTime + 0.001);

            const bpm = parseInt(bpmSlider.value, 10);
            const intervalMs = (60 / bpm) * 1000;

            // 即座に1回目を実行
            tick();
            
            // 指定BPMでインターバル実行
            timerId = setInterval(tick, intervalMs);

            isPlaying = true;
            startBtn.textContent = 'STOP';
            startBtn.classList.add('playing');
        }
    }

    // BPM変更時の処理
    bpmSlider.addEventListener('input', (e) => {
        bpmDisplay.textContent = e.target.value;
    });

    bpmSlider.addEventListener('change', () => {
        // 再生中にBPMが変更されたら、一度止めて新しいBPMで再開
        if (isPlaying) {
            clearInterval(timerId);
            const bpm = parseInt(bpmSlider.value, 10);
            const intervalMs = (60 / bpm) * 1000;
            timerId = setInterval(tick, intervalMs);
        }
    });

    startBtn.addEventListener('click', toggleMetronome);
});
