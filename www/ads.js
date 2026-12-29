// www/ads.js - VidyaSagar (5-Min Timed Interstitial + Rewarded Hint + Banner + Sound)

const AD_CONFIG = {
    bannerId: 'ca-app-pub-3940256099942544/6300978111',       // Google Test Banner ID
    interstitialId: 'ca-app-pub-3940256099942544/1033173712', // Google Test Interstitial ID
    rewardedId: 'ca-app-pub-3940256099942544/5224354917'      // Google Test Rewarded ID
};

// --- 1. Offline Sound Effects ---
const SoundFX = {
    ctx: null,
    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) this.ctx = new AudioCtx();
        }
    },
    playTone(freq, type, duration, delay = 0) {
        try {
            this.init();
            if (!this.ctx) return;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, this.ctx.currentTime + delay);
            gain.gain.setValueAtTime(0.14, this.ctx.currentTime + delay);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + delay + duration);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(this.ctx.currentTime + delay);
            osc.stop(this.ctx.currentTime + delay + duration);
        } catch (e) {}
    },
    tap() { this.playTone(520, 'sine', 0.08); },
    correct() { this.playTone(587.33, 'triangle', 0.14, 0); this.playTone(880, 'triangle', 0.25, 0.12); },
    wrong() { this.playTone(220, 'sawtooth', 0.18, 0); this.playTone(165, 'sawtooth', 0.28, 0.14); },
    coin() { this.playTone(987.77, 'sine', 0.1, 0); this.playTone(1318.51, 'sine', 0.22, 0.08); }
};

// --- 2. Student Profile ---
function getStudentProfile() {
    const raw = localStorage.getItem('vidyasagar_student');
    return raw ? JSON.parse(raw) : null;
}

function saveStudentProfile(name, std) {
    localStorage.setItem('vidyasagar_student', JSON.stringify({ name: name.trim(), std: std.toString() }));
}

function logoutStudent() {
    SoundFX.tap();
    if (confirm('શું તમે બીજું ધોરણ પસંદ કરવા માટે Logout કરવા માંગો છો?')) {
        localStorage.removeItem('vidyasagar_student');
        window.location.href = 'index.html';
    }
}

// --- 3. Wallet & Coins (1000 Points = ₹2) ---
function getCoins() { return parseInt(localStorage.getItem('vidyasagar_coins') || '10', 10); }
function addCoins(amount) {
    const updated = getCoins() + amount;
    localStorage.setItem('vidyasagar_coins', updated.toString());
    updateCoinUI();
    return updated;
}
function deductCoins(amount) {
    const current = getCoins();
    if (current < amount) return false;
    localStorage.setItem('vidyasagar_coins', (current - amount).toString());
    updateCoinUI();
    return true;
}
function getRupeeValue(coins) { return ((coins / 1000) * 2).toFixed(2); }
function updateCoinUI() {
    const total = getCoins();
    document.querySelectorAll('.coin-count').forEach(el => el.textContent = total);
    document.querySelectorAll('.rupee-count').forEach(el => el.textContent = getRupeeValue(total));
}
// --- 4. AdMob Banner + 5-Minute Time-Based Interstitial + Rewarded Ad ---
const FIVE_MINUTES_MS = 5 * 60 * 1000;

function startFiveMinuteAdTimer() {
    if (!localStorage.getItem('vidyasagar_last_ad_time')) {
        localStorage.setItem('vidyasagar_last_ad_time', Date.now().toString());
    }
    setInterval(() => {
        const lastTime = parseInt(localStorage.getItem('vidyasagar_last_ad_time') || '0', 10);
        if (Date.now() - lastTime >= FIVE_MINUTES_MS) {
            localStorage.setItem('vidyasagar_last_ad_time', Date.now().toString());
            showInterstitialAd();
        }
    }, 15000);
}

document.addEventListener('DOMContentLoaded', async () => {
    updateCoinUI();
    startFiveMinuteAdTimer();

    if (window.Capacitor && window.Capacitor.Plugins) {
        const { AdMob, App } = window.Capacitor.Plugins;

        if (AdMob) {
            try {
                await AdMob.initialize({ requestTrackingAuthorization: true });
                await AdMob.showBanner({
                    adId: AD_CONFIG.bannerId,
                    adSize: 'ADAPTIVE_BANNER',
                    position: 'BOTTOM_CENTER',
                    margin: 0,
                    isTesting: true
                });
                prepareInterstitial();
                prepareRewarded();
            } catch (e) {}
        }

        if (App) {
            App.addListener('backButton', () => {
                const modals = ['helpModal', 'walletModal'];
                for (const id of modals) {
                    const m = document.getElementById(id);
                    if (m && m.style.display === 'flex') { m.style.display = 'none'; return; }
                }
                if (window.location.pathname.includes('exam.html')) {
                    if (typeof goBack === 'function') goBack();
                    else window.location.href = 'index.html';
                } else if (confirm('શું તમે VidyaSagar એપ બંધ કરવા માંગો છો?')) {
                    App.exitApp();
                }
            });
        }
    }
});

async function prepareInterstitial() {
    if (window.Capacitor?.Plugins?.AdMob) {
        try { await window.Capacitor.Plugins.AdMob.prepareInterstitial({ adId: AD_CONFIG.interstitialId, isTesting: true }); } catch (e) {}
    }
}

async function showInterstitialAd(callback) {
    if (window.Capacitor?.Plugins?.AdMob) {
        try {
            await window.Capacitor.Plugins.AdMob.showInterstitial();
            prepareInterstitial();
            if (callback) callback();
        } catch (e) { if (callback) callback(); }
    } else { if (callback) callback(); }
}

async function prepareRewarded() {
    if (window.Capacitor?.Plugins?.AdMob) {
        try { await window.Capacitor.Plugins.AdMob.prepareRewardVideoAd({ adId: AD_CONFIG.rewardedId, isTesting: true }); } catch (e) {}
    }
}

async function showRewardedHintAd(onRewardSuccess) {
    if (window.Capacitor?.Plugins?.AdMob) {
        const AdMob = window.Capacitor.Plugins.AdMob;
        try {
            const listener = await AdMob.addListener('onRewardedVideoAdReward', () => {
                listener.remove();
                if (onRewardSuccess) onRewardSuccess();
            });
            await AdMob.showRewardVideoAd();
            prepareRewarded();
        } catch (e) { if (onRewardSuccess) onRewardSuccess(); }
    } else { if (onRewardSuccess) onRewardSuccess(); }
}
