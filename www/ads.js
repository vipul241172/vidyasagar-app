// www/ads.js - VidyaSagar App (AdMob + Coins + Android Back Button)

const AD_CONFIG = {
    bannerId: 'ca-app-pub-3940256099942544/6300978111',       // Google Test Banner ID
    interstitialId: 'ca-app-pub-3940256099942544/1033173712', // Google Test Interstitial ID
    rewardedId: 'ca-app-pub-3940256099942544/5224354917'      // Google Test Rewarded ID
};

// --- 1. Coins Management System ---
function getCoins() {
    return parseInt(localStorage.getItem('vidyasagar_coins') || '10', 10);
}

function addCoins(amount) {
    const current = getCoins();
    const updated = current + amount;
    localStorage.setItem('vidyasagar_coins', updated.toString());
    updateCoinUI();
    return updated;
}

function updateCoinUI() {
    const coinEls = document.querySelectorAll('.coin-count');
    const total = getCoins();
    coinEls.forEach(el => {
        el.textContent = total;
    });
}

// --- 2. Capacitor AdMob & Back Button Setup ---
document.addEventListener('DOMContentLoaded', async () => {
    updateCoinUI();

    if (window.Capacitor && window.Capacitor.Plugins) {
        const { AdMob, App } = window.Capacitor.Plugins;

        // Initialize AdMob & Show Banner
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
            } catch (e) {
                console.log('AdMob Init Error:', e);
            }
        }

        // Android Hardware Back Button Handler
        if (App) {
            App.addListener('backButton', () => {
                const helpModal = document.getElementById('helpModal');
                if (helpModal && helpModal.style.display === 'flex') {
                    helpModal.style.display = 'none';
                    return;
                }

                const isExamPage = window.location.pathname.includes('exam.html');
                if (isExamPage) {
                    window.location.href = 'index.html';
                } else {
                    if (confirm('શું તમે VidyaSagar એપ બંધ કરવા માંગો છો?')) {
                        App.exitApp();
                    }
                }
            });
        }
    }
});

// --- 3. Interstitial Ad (Quiz પૂરી થયા પછી) ---
async function prepareInterstitial() {
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob) {
        try {
            await window.Capacitor.Plugins.AdMob.prepareInterstitial({
                adId: AD_CONFIG.interstitialId,
                isTesting: true
            });
        } catch (e) {
            console.log('Interstitial Prepare Error:', e);
        }
    }
}

async function showInterstitialAd(callback) {
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob) {
        try {
            await window.Capacitor.Plugins.AdMob.showInterstitial();
            prepareInterstitial();
            if (callback) callback();
        } catch (e) {
            if (callback) callback();
        }
    } else {
        if (callback) callback();
    }
}

// --- 4. Rewarded Ad (💡 50-50 Hint માટે) ---
async function prepareRewarded() {
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob) {
        try {
            await window.Capacitor.Plugins.AdMob.prepareRewardVideoAd({
                adId: AD_CONFIG.rewardedId,
                isTesting: true
            });
        } catch (e) {
            console.log('Rewarded Prepare Error:', e);
        }
    }
}

async function showRewardedHintAd(onRewardSuccess) {
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob) {
        const AdMob = window.Capacitor.Plugins.AdMob;
        try {
            const listener = await AdMob.addListener('onRewardedVideoAdReward', () => {
                listener.remove();
                if (onRewardSuccess) onRewardSuccess();
            });
            await AdMob.showRewardVideoAd();
            prepareRewarded();
        } catch (e) {
            if (onRewardSuccess) onRewardSuccess();
        }
    } else {
        if (onRewardSuccess) onRewardSuccess();
    }
}

