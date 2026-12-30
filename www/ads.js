// www/ads.js - VidhyaSagar Student+Std Wallet, Sound Effects & AdMob (Part 1)
const ADMOB_CONFIG = {
    bannerId: 'ca-app-pub-2716760495479100/7458732419',
    rewardedId: 'ca-app-pub-2716760495479100/8686217121',
    isTesting: false
};

const SoundFX = {
    ctx: null,
    init() {
        if (!this.ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC) this.ctx = new AC();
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
            gain.gain.setValueAtTime(0.15, this.ctx.currentTime + delay);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + delay + duration);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(this.ctx.currentTime + delay);
            osc.stop(this.ctx.currentTime + delay + duration);
        } catch (e) {}
    },
    tap() { this.playTone(520, 'sine', 0.08); },
    correct() { this.playTone(587.33, 'triangle', 0.12, 0); this.playTone(880, 'triangle', 0.25, 0.1); },
    wrong() { this.playTone(220, 'sawtooth', 0.18, 0); this.playTone(175, 'sawtooth', 0.25, 0.14); },
    coin() { this.playTone(987.77, 'sine', 0.1, 0); this.playTone(1318.51, 'sine', 0.3, 0.09); }
};

function getStudentProfile() {
    const raw = localStorage.getItem('vidhyasagar_student_profile') || localStorage.getItem('vidyasagar_student_profile');
    return raw ? JSON.parse(raw) : null;
}

function getWalletKey() {
    const p = getStudentProfile();
    if (!p || !p.name) return 'vidhyasagar_coins_guest_6';
    const cleanName = p.name.trim().toLowerCase().replace(/\s+/g, '_');
    return 'vidhyasagar_coins_' + cleanName + '_' + p.std;
}
// www/ads.js - Part 2 of 2
function saveStudentProfile(name, std) {
    const profile = { name: name.trim(), std: parseInt(std, 10) };
    localStorage.setItem('vidhyasagar_student_profile', JSON.stringify(profile));
    const wKey = getWalletKey();
    if (localStorage.getItem(wKey) === null) {
        localStorage.setItem(wKey, '0');
    }
    updateCoinUI();
}

function logoutStudent() {
    SoundFX.tap();
    localStorage.removeItem('vidhyasagar_student_profile');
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

function updateCoinUI() {
    const coins = getCoins();
    const possibleIds = ['coinBalance', 'walletBalance', 'userCoins', 'examCoinBalance', 'modalCoinBalance', 'headerCoins'];
    possibleIds.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.innerText = el.innerText.includes('Coins') ? `Coins ${coins} P` : `${coins} Pts`;
        }
    });
    document.querySelectorAll('.coin-display, .wallet-points').forEach(el => {
        el.innerText = coins + ' Pts';
    });
}

function addCoins(amount) {
    const updated = getCoins() + amount;
    localStorage.setItem(getWalletKey(), updated.toString());
    SoundFX.coin();
    updateCoinUI();
    return updated;
}

function deductCoins(amount) {
    const current = getCoins();
    if (current < amount) return false;
    const updated = current - amount;
    localStorage.setItem(getWalletKey(), updated.toString());
    SoundFX.tap();
    updateCoinUI();
    return true;
}

// Home Page & Modal "Ad જુઓ (+5 Pts)" બટન માટે
async function watchBonusAd() {
    SoundFX.tap();
    const today = new Date().toDateString();
    const countKey = getWalletKey() + '_ad_count_' + today;
    let count = parseInt(localStorage.getItem(countKey) || '0', 10);

    if (count >= 5) {
        alert('આજની 5 Bonus Ad ની લિમિટ પૂરી થઈ ગઈ છે! આવતીકાલે ફરી પ્રયાસ કરો.');
        return;
    }

    const grantReward = () => {
        count++;
        localStorage.setItem(countKey, count.toString());
        addCoins(5);
        const adCountEl = document.getElementById('dailyAdCount');
        if (adCountEl) adCountEl.innerText = count;
        alert('🎉 અભિનંદન! તમને +5 Study Points મળ્યા છે.');
    };

    try {
        const AdMob = window.Capacitor?.Plugins?.AdMob;
        if (!AdMob) {
            // Browser / Web ટેસ્ટિંગ માટે તરત Reward આપો
            grantReward();
            return;
        }
        let rewarded = false;
        const rList = await AdMob.addListener('onRewardedVideoAdReward', () => { rewarded = true; });
        const dList = await AdMob.addListener('onRewardedVideoAdDismissed', () => {
            rList.remove();
            dList.remove();
            if (rewarded) grantReward();
        });
        await AdMob.prepareRewardVideoAd({ adId: ADMOB_CONFIG.rewardedId, isTesting: ADMOB_CONFIG.isTesting });
        await AdMob.showRewardVideoAd();
    } catch (e) {
        grantReward();
    }
}

async function initVidhyaSagarAds() {
    updateCoinUI();
    try {
        const AdMob = window.Capacitor?.Plugins?.AdMob;
        if (AdMob) {
            await AdMob.initialize({ requestTrackingAuthorization: true });
            await AdMob.showBanner({
                adId: ADMOB_CONFIG.bannerId,
                adSize: 'ADAPTIVE_BANNER',
                position: 'BOTTOM_CENTER',
                isTesting: ADMOB_CONFIG.isTesting
            });
        }
    } catch (e) {}
}

document.addEventListener('DOMContentLoaded', initVidhyaSagarAds);
