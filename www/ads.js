// VidhyaSagar AdMob Controller (Google Official Test IDs)
const AD_CONFIG = {
  bannerId: 'ca-app-pub-3940256099942544/6300978111',       // Test Banner ID
  interstitialId: 'ca-app-pub-3940256099942544/1033173712', // Test Full-Screen ID
  rewardedId: 'ca-app-pub-3940256099942544/5224354917'      // Test Rewarded ID
};

let admobPlugin = null;
let isInterstitialReady = false;
let isRewardedReady = false;

// 1. એપ ખૂલતા જ AdMob શરૂ કરો અને બધી સ્ક્રીનમાં સૌથી નીચે Banner Ad બતાવો
document.addEventListener('DOMContentLoaded', async () => {
  await initVidhyaSagarAds();
});

async function initVidhyaSagarAds() {
  try {
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob) {
      admobPlugin = window.Capacitor.Plugins.AdMob;

      await admobPlugin.initialize({
        requestTrackingAuthorization: true,
        initializeForTesting: true
      });

      // બધી સ્ક્રીન (Home + Exam + Test Paper) પર સૌથી નીચે Banner Ad બતાવો (margin: 0 સાથે)
      await admobPlugin.showBanner({
        adId: AD_CONFIG.bannerId,
        adSize: 'ADAPTIVE_BANNER',
        position: 'BOTTOM_CENTER',
        margin: 0,
        isTesting: true
      });

      // Full-Screen અને Rewarded Ad પહેલેથી લોડ (Preload) કરી રાખો
      preloadInterstitialAd();
      preloadRewardedAd();
    }
  } catch (err) {
    console.warn('AdMob Init Warning:', err);
  }
}

// 2. Full-Screen (Interstitial) Ad લોડ અને શો કરવાનું ફંક્શન (Level/Unit પૂરું થતાં ચાલશે)
async function preloadInterstitialAd() {
  if (!admobPlugin) return;
  try {
    await admobPlugin.prepareInterstitial({
      adId: AD_CONFIG.interstitialId,
      isTesting: true
    });
    isInterstitialReady = true;
  } catch (e) {
    isInterstitialReady = false;
  }
}

async function showInterstitialAd() {
  if (!admobPlugin) return;
  try {
    if (!isInterstitialReady) {
      await preloadInterstitialAd();
    }
    await admobPlugin.showInterstitial();
    isInterstitialReady = false;
    preloadInterstitialAd(); // આગામી લેવલ માટે ફરીથી લોડ કરો
  } catch (e) {
    console.warn('Interstitial Show Error:', e);
  }
}

// 3. Rewarded Video Ad ફંક્શન (વિદ્યાર્થીને બોનસ Points આપવા માટે)
async function preloadRewardedAd() {
  if (!admobPlugin) return;
  try {
    await admobPlugin.prepareRewardVideoAd({
      adId: AD_CONFIG.rewardedId,
      isTesting: true
    });
    isRewardedReady = true;
  } catch (e) {
    isRewardedReady = false;
  }
}

async function showRewardedAd(onRewardEarned) {
  if (!admobPlugin) {
    // જો બ્રાઉઝરમાં ટેસ્ટ કરતા હો તો સીધા 25 પોઈન્ટ્સ આપો
    if (typeof onRewardEarned === 'function') onRewardEarned(25);
    return;
  }

  try {
    if (!isRewardedReady) {
      await preloadRewardedAd();
    }

    const rewardListener = await admobPlugin.addListener('onRewardedVideoAdReward', (reward) => {
      const pts = (reward && reward.amount) ? reward.amount : 25;
      if (typeof onRewardEarned === 'function') onRewardEarned(pts);
      rewardListener.remove();
    });

    await admobPlugin.showRewardVideoAd();
    isRewardedReady = false;
    preloadRewardedAd(); // આગામી વખત માટે ફરી લોડ કરો
  } catch (e) {
    console.warn('Rewarded Ad Error:', e);
    alert('હમણાં વિડિયો જાહેરાત ઉપલબ્ધ નથી, થોડીવાર પછી પ્રયત્ન કરો.');
  }
}
