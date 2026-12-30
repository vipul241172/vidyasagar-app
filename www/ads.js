// www/ads.js - VidyaSagar Student+Std Wallet, Sound Effects & AdMob
const ADMOB_CONFIG = {
    bannerId: 'ca-app-pub-2716760495479100/7458732419',
    rewardedId: 'ca-app-pub-2716760495479100/8686217121',
    isTesting: false
};

const SoundFX = {
    ctx: null,
    init() { if (!this.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) this.ctx = new AC(); } },
    playTone(freq, type, duration, delay = 0) {
        try {
            this.init(); if (!this.ctx) return;
            const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
            osc.type = type; osc.frequency.setValueAtTime(freq, this.ctx.currentTime + delay);
            gain.gain.setValueAtTime(0.15, this.ctx.currentTime + delay);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + delay + duration);
            osc.connect(gain); gain.connect(this.ctx.destination);
            osc.start(this.ctx.currentTime + delay); osc.stop(this.ctx.currentTime + delay + duration);
        } catch (e) {}
    },
    tap() { this.playTone(520, 'sine', 0.08); },
    correct() { this.playTone(587.33, 'triangle', 0.12, 0); this.playTone(880, 'triangle', 0.25, 0.1); },
    wrong() { this.playTone(220, 'sawtooth', 0.18, 0); this.playTone(175, 'sawtooth', 0.25, 0.14); },
    coin() { this.playTone(987.77, 'sine', 0.1, 0); this.playTone(1318.51, 'sine', 0.3, 0.09); }
};

function getStudentProfile() {
    const raw = localStorage.getItem('vidyasagar_student_profile');
    return raw ? JSON.parse(raw) : null;
}

function getWalletKey() {
    const p = getStudentProfile();
    if (!p || !p.name) return 'vidyasagar_coins_guest_6';
    const cleanName = p.name.trim().toLowerCase().replace(/\s+/g, '_');
    return 'vidyasagar_coins_' + cleanName + '_' + p.std;
}

function saveStudentProfile(name, std) {
    const profile = { name: name.trim(), std: parseInt(std, 10) };
    localStorage.setItem('vidyasagar_student_profile', JSON.stringify(profile));
    const wKey = getWalletKey();
    if (localStorage.getItem(wKey) === null) {
        localStorage.setItem(wKey, '0');
    }
    updateCoinUI();
}

function logoutStudent() {
    SoundFX.tap();
    localStorage.removeItem('vidyasagar_student_profile');
    window.location.href = 'index.html';
}

function getCoins() {
    const wKey = getWalletKey();
    const val = localStorage.getItem(wKey);
    if (val === null) {
        localStorage.setItem(wKey, '0');
        return 0;
    }
    return parseInt(val, 10) || 0;
}

function addCoins(amount) {
    const updated = getCoins() + amount;
    localStorage.setItem(getWalletKey(), updated.toString());
    updateCoinUI();
    return updated;
}

function deductCoins(amount) {
    const current = getCoins();
    if (current < amount) return false;
    const updated = current - amount;
    localStorage.setItem(getWalletKey(), updated.toString());
    updateCoinUI();
    return true;
}

async function showRewardedHintAd(onRewardEarned, onFailed) {
    try {
        const AdMob = window.Capacitor?.Plugins?.AdMob;
        if (!AdMob) {
            if (onFailed) onFailed();
            return;
        }
        let rewarded = false;
        const rewardListener = await AdMob.addListener('onRewardedVideoAdReward', () => { rewarded = true; });
        const dismissListener = await AdMob.addListener('onRewardedVideoAdDismissed', () => {
            rewardListener.remove(); dismissListener.remove();
            if (rewarded && onRewardEarned) onRewardEarned();
            else if (onFailed) onFailed();
        });
        await AdMob.prepareRewardVideoAd({ adId: ADMOB_CONFIG.rewardedId, isTesting: ADMOB_CONFIG.isTesting });
        await AdMob.showRewardVideoAd();
    } catch (err) {
        if (onFailed) onFailed();
    }
}

async function showRewardedHintAd(onRewardEarned) {
    try {
        const AdMob = window.Capacitor?.Plugins?.AdMob;
        if (!AdMob) { if (onRewardEarned) onRewardEarned(); return; }
        let rewarded = false;
        const rewardListener = await AdMob.addListener('onRewardedVideoAdReward', () => { rewarded = true; });
        const dismissListener = await AdMob.addListener('onRewardedVideoAdDismissed', () => {
            rewardListener.remove(); dismissListener.remove();
            if (rewarded && onRewardEarned) onRewardEarned();
        });
        await AdMob.prepareRewardVideoAd({ adId: ADMOB_CONFIG.rewardedId, isTesting: ADMOB_CONFIG.isTesting });
        await AdMob.showRewardVideoAd();
    } catch (err) { if (onRewardEarned) onRewardEarned(); }
}

document.addEventListener('DOMContentLoaded', initVidyaSagarAds);
