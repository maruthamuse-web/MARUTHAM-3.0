import type { PreferredLanguage } from "../types/marutham";

export interface UiTranslations {
  welcomeBack: string;
  platformTagline: string;
  heroTitle: string;
  heroSubtitle: string;
  myFarmSummary: string;
  recommendedCrops: string;
  relevantSchemes: string;
  localWeather: string;
  localMandiPrices: string;
  seasonalGuidance: string;
  cropHealthHelp: string;
  notificationsTitle: string;
  openMyFarm: string;
  openCropDoctor: string;
  askMaruthamAi: string;
  activeCropsCount: string;
  totalFarmArea: string;
  agroClimaticZone: string;
  allServicesHeading: string;
  smartCropCalendar: string;
  openCropCalendar: string;
  todaysTasks: string;
  upcomingActivities: string;
  overdueActivities: string;
  upcomingHarvests: string;
  cropGrowthProgress: string;
  smartReminders: string;
  monthlyView: string;
  weeklyView: string;
  seasonalView: string;
  cropWiseView: string;
  stateWiseView: string;
  districtWiseView: string;
  markCompleted: string;
  completedLabel: string;
  snoozeLabel: string;
}

const EN_LABELS: UiTranslations = {
  welcomeBack: "Welcome back",
  platformTagline: "Smart Agriculture Platform for Farmers",
  heroTitle: "Simple, reliable farming tools in one place",
  heroSubtitle:
    "Check crop leaf diseases with AI, follow local weather and irrigation advice, discover government subsidies, and track farm profits with zero clutter.",
  myFarmSummary: "My Farm Summary",
  recommendedCrops: "Recommended Crops for Your District",
  relevantSchemes: "Relevant Government Schemes",
  localWeather: "Local Weather",
  localMandiPrices: "Local Mandi Prices",
  seasonalGuidance: "Seasonal Farming Guidance",
  cropHealthHelp: "Crop Health Assistance",
  notificationsTitle: "Farm Advisories & Notifications",
  openMyFarm: "Open My Farm",
  openCropDoctor: "Open AI Crop Doctor",
  askMaruthamAi: "Ask Marutham AI",
  activeCropsCount: "Active Crops",
  totalFarmArea: "Total Farm Area",
  agroClimaticZone: "Agro-Climatic Zone",
  allServicesHeading: "All 16 MARUTHAM Farmer Services",
  smartCropCalendar: "Smart Crop Calendar",
  openCropCalendar: "Open Smart Crop Calendar",
  todaysTasks: "Today's Farming Tasks",
  upcomingActivities: "Upcoming Crop Activities",
  overdueActivities: "Overdue Activities",
  upcomingHarvests: "Upcoming Harvests",
  cropGrowthProgress: "Crop Growth Progress",
  smartReminders: "Smart Farm Reminders",
  monthlyView: "Monthly",
  weeklyView: "Weekly",
  seasonalView: "Seasonal",
  cropWiseView: "Crop-Wise",
  stateWiseView: "State-Wise",
  districtWiseView: "District-Wise",
  markCompleted: "Mark Completed",
  completedLabel: "Completed",
  snoozeLabel: "Snooze",
};

const TRANSLATIONS: Record<PreferredLanguage, Partial<UiTranslations>> = {
  English: EN_LABELS,
  Tamil: {
    welcomeBack: "நல்வரவு",
    platformTagline: "விவசாயிகளுக்கான ஸ்மார்ட் வேளாண் தளம்",
    heroTitle: "எளிய மற்றும் நம்பகமான வேளாண் கருவிகள் ஒரே இடத்தில்",
    myFarmSummary: "என் பண்ணை சுருக்கம்",
    recommendedCrops: "உங்கள் மாவட்டத்திற்கு ஏற்ற பயிர்கள்",
    relevantSchemes: "பொருத்தமான அரசு திட்டங்கள்",
    localWeather: "உள்ளூர் வானிலை",
    localMandiPrices: "உள்ளூர் மண்டி விலைகள்",
    seasonalGuidance: "பருவகால வேளாண் வழிகாட்டுதல்",
    cropHealthHelp: "பயிர் நல உதவி",
    notificationsTitle: "வேளாண் அறிவிப்புகள்",
    openMyFarm: "என் பண்ணையைத் திற",
    openCropDoctor: "AI பயிர் மருத்துவர்",
    askMaruthamAi: "மருதம் AI-யிடம் கேளுங்கள்",
    activeCropsCount: "செயலில் உள்ள பயிர்கள்",
    totalFarmArea: "மொத்த நிலப்பரப்பு",
    agroClimaticZone: "வேளாண் காலநிலை மண்டலம்",
    allServicesHeading: "அனைத்து 16 மருதம் விவசாய சேவைகள்",
    smartCropCalendar: "ஸ்மார்ட் பயிர் நாட்காட்டி",
    openCropCalendar: "ஸ்மார்ட் பயிர் நாட்காட்டி",
    todaysTasks: "இன்றைய வேளாண் பணிகள்",
    upcomingActivities: "வரவிருக்கும் பயிர் பணிகள்",
    overdueActivities: "தாமதமான பணிகள்",
    upcomingHarvests: "வரவிருக்கும் அறுவடைகள்",
    cropGrowthProgress: "பயிர் வளர்ச்சி நிலை",
    smartReminders: "ஸ்மார்ட் நினைவூட்டல்கள்",
    monthlyView: "மாதாந்திர",
    weeklyView: "வாராந்திர",
    seasonalView: "பருவகால",
    cropWiseView: "பயிர் வாரியாக",
    stateWiseView: "மாநில வாரியாக",
    districtWiseView: "மாவட்ட வாரியாக",
    markCompleted: "முடிந்தது எனக் குறி",
    completedLabel: "முடிந்தது",
    snoozeLabel: "ஒத்திவை",
  },
  Kannada: {
    welcomeBack: "ಸುಸ್ವಾಗತ",
    platformTagline: "ರೈತರಿಗಾಗಿ ಸ್ಮಾರ್ಟ್ ಕೃಷಿ ವೇದಿಕೆ",
    heroTitle: "ಸರಳ, ವಿಶ್ವಾಸಾರ್ಹ ಕೃಷಿ ಸಾಧನಗಳು ಒಂದೇ ಸ್ಥಳದಲ್ಲಿ",
    myFarmSummary: "ನನ್ನ ಕೃಷಿ ಸಾರಾಂಶ",
    recommendedCrops: "ನಿಮ್ಮ ಜಿಲ್ಲೆಗೆ ಸೂಕ್ತ ಬೆಳೆಗಳು",
    relevantSchemes: "ಸಂಬಂಧಿತ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು",
    localWeather: "ಸ್ಥಳೀಯ ಹವಾಮಾನ",
    localMandiPrices: "ಸ್ಥಳೀಯ ಮಂಡಿ ಬೆಲೆಗಳು",
    seasonalGuidance: "ಋತುಮಾನ ಕೃಷಿ ಮಾರ್ಗದರ್ಶನ",
    cropHealthHelp: "ಬೆಳೆ ಆರೋಗ್ಯ ಸಹಾಯ",
    notificationsTitle: "ಕೃಷಿ ಸೂಚನೆಗಳು",
    openMyFarm: "ನನ್ನ ಕೃಷಿ ತೆರೆಯಿರಿ",
    openCropDoctor: "AI ಬೆಳೆ ವೈದ್ಯರು",
    askMaruthamAi: "ಮರುತಂ AI ಕೇಳಿ",
    activeCropsCount: "ಸಕ್ರಿಯ ಬೆಳೆಗಳು",
    totalFarmArea: "ಒಟ್ಟು ಕೃಷಿ ಭೂಮಿ",
    agroClimaticZone: "ಕೃಷಿ-ಹವಾಮಾನ ವಲಯ",
    allServicesHeading: "ಎಲ್ಲಾ 16 ಮರುತಂ ರೈತ ಸೇವೆಗಳು",
    smartCropCalendar: "ಸ್ಮಾರ್ಟ್ ಬೆಳೆ ಕ್ಯಾಲೆಂಡರ್",
    openCropCalendar: "ಸ್ಮಾರ್ಟ್ ಬೆಳೆ ಕ್ಯಾಲೆಂಡರ್",
    todaysTasks: "ಇಂದಿನ ಕೃಷಿ ಕಾರ್ಯಗಳು",
    upcomingActivities: "ಮುಂಬರುವ ಬೆಳೆ ಚಟುವಟಿಕೆಗಳು",
    overdueActivities: "ಬಾಕಿ ಇರುವ ಕಾರ್ಯಗಳು",
    upcomingHarvests: "ಮುಂಬರುವ ಕೊಯ್ಲು",
    cropGrowthProgress: "ಬೆಳೆ ಬೆಳವಣಿಗೆ ಪ್ರಗತಿ",
    smartReminders: "ಸ್ಮಾರ್ಟ್ ಜ್ಞಾಪನೆಗಳು",
    monthlyView: "ಮಾಸಿಕ",
    weeklyView: "ಸಾಪ್ತಾಹಿಕ",
    seasonalView: "ಋತುಮಾನ",
    cropWiseView: "ಬೆಳೆ ಪ್ರಕಾರ",
    stateWiseView: "ರಾಜ್ಯ ಪ್ರಕಾರ",
    districtWiseView: "ಜಿಲ್ಲೆ ಪ್ರಕಾರ",
    markCompleted: "ಪೂರ್ಣಗೊಂಡಿದೆ",
    completedLabel: "ಪೂರ್ಣ",
    snoozeLabel: "ಮುಂದೂಡಿ",
  },
  Hindi: {
    welcomeBack: "स्वागत है",
    platformTagline: "किसानों के लिए स्मार्ट कृषि मंच",
    heroTitle: "सरल और भरोसेमंद खेती उपकरण एक ही जगह",
    myFarmSummary: "मेरे खेत का सारांश",
    recommendedCrops: "आपके जिले के लिए उपयुक्त फसलें",
    relevantSchemes: "संबंधित सरकारी योजनाएं",
    localWeather: "स्थानीय मौसम",
    localMandiPrices: "स्थानीय मंडी भाव",
    seasonalGuidance: "मौसमी खेती मार्गदर्शन",
    cropHealthHelp: "फसल स्वास्थ्य सहायता",
    notificationsTitle: "कृषि सूचनाएं और सलाह",
    openMyFarm: "मेरा खेत खोलें",
    openCropDoctor: "AI फसल डॉक्टर",
    askMaruthamAi: "मरुतम AI से पूछें",
    activeCropsCount: "सक्रिय फसलें",
    totalFarmArea: "कुल कृषि भूमि",
    agroClimaticZone: "कृषि-जलवायु क्षेत्र",
    allServicesHeading: "सभी 16 मरुतम किसान सेवाएं",
    smartCropCalendar: "स्मार्ट फसल कैलेंडर",
    openCropCalendar: "स्मार्ट फसल कैलेंडर",
    todaysTasks: "आज के खेती कार्य",
    upcomingActivities: "आगामी फसल गतिविधियां",
    overdueActivities: "लंबित कार्य",
    upcomingHarvests: "आगामी कटाई",
    cropGrowthProgress: "फसल वृद्धि प्रगति",
    smartReminders: "स्मार्ट कृषि रिमाइंडर",
    monthlyView: "मासिक",
    weeklyView: "साप्ताहिक",
    seasonalView: "मौसमी",
    cropWiseView: "फसल अनुसार",
    stateWiseView: "राज्य अनुसार",
    districtWiseView: "जिला अनुसार",
    markCompleted: "पूर्ण चिह्नित करें",
    completedLabel: "पूर्ण",
    snoozeLabel: "टालें",
  },
  Assamese: {
    welcomeBack: "স্বাগতম",
    platformTagline: "কৃষকসকলৰ বাবে স্মাৰ্ট কৃষি মঞ্চ",
    heroTitle: "সহজ আৰু নিৰ্ভৰযোগ্য কৃষি সঁজুলি একে ঠাইতে",
    myFarmSummary: "মোৰ খেতিৰ সাৰাংশ",
    recommendedCrops: "আপোনাৰ জিলাৰ বাবে উপযোগী শস্য",
    relevantSchemes: "প্ৰাসংগিক চৰকাৰী আঁচনিসমূহ",
    localWeather: "স্থানীয় বতৰ",
    localMandiPrices: "স্থানীয় বজাৰ দৰ",
    seasonalGuidance: "ঋতুভিত্তিক কৃষি নিৰ্দেশনা",
    cropHealthHelp: "শস্য স্বাস্থ্য সহায়",
    notificationsTitle: "কৃষি জাননী আৰু পৰামৰ্শ",
    openMyFarm: "মোৰ খেতি খোলক",
    openCropDoctor: "AI শস্য চিকিৎসক",
    askMaruthamAi: "মৰুথাম AI-ক সোধক",
    activeCropsCount: "সক্ৰিয় শস্য",
    totalFarmArea: "মুঠ কৃষি ভূমি",
    agroClimaticZone: "কৃষি-জলবায়ু অঞ্চল",
    allServicesHeading: "সকলো ১৬টা মৰুথাম কৃষক সেৱা",
    smartCropCalendar: "স্মাৰ্ট শস্য কেলেণ্ডাৰ",
    openCropCalendar: "স্মাৰ্ট শস্য কেলেণ্ডাৰ",
    todaysTasks: "আজিৰ কৃষি কাম",
    upcomingActivities: "আগন্তুক শস্য কাম",
    overdueActivities: "বাকী থকা কাম",
    upcomingHarvests: "আগন্তুক শস্য চপোৱা",
    cropGrowthProgress: "শস্য বৃদ্ধিৰ অগ্ৰগতি",
    smartReminders: "স্মাৰ্ট সোঁৱৰণী",
    monthlyView: "মাহিলী",
    weeklyView: "সাপ্তাহিক",
    seasonalView: "ঋতুভিত্তিক",
    cropWiseView: "শস্য অনুসৰি",
    stateWiseView: "ৰাজ্য অনুসৰি",
    districtWiseView: "জিলা অনুসৰি",
    markCompleted: "সম্পূৰ্ণ চিহ্নিত কৰক",
    completedLabel: "সম্পূৰ্ণ",
    snoozeLabel: "পিছুৱাওক",
  },
  Telugu: {
    welcomeBack: "స్వాగతం",
    platformTagline: "రైతుల కోసం స్మార్ట్ వ్యవసాయ వేదిక",
    heroTitle: "సరళమైన, నమ్మకమైన వ్యవసాయ సాధనాలు ఒకే చోట",
    myFarmSummary: "నా పొలం సారాంశం",
    recommendedCrops: "మీ జిల్లాకు అనువైన పంటలు",
    relevantSchemes: "అర్హమైన ప్రభుత్వ పథకాలు",
    localWeather: "స్థానిక వాతావరణం",
    localMandiPrices: "స్థానిక మండి ధరలు",
    seasonalGuidance: "సీజనల్ వ్యవసాయ మార్గదర్శకం",
    cropHealthHelp: "పంట ఆరోగ్య సహాయం",
    notificationsTitle: "వ్యవసాయ సూచనలు",
    openMyFarm: "నా పొలం తెరవండి",
    openCropDoctor: "AI పంట డాక్టర్",
    askMaruthamAi: "మరుతం AIని అడగండి",
    activeCropsCount: "ప్రస్తుత పంటలు",
    totalFarmArea: "మొత్తం పొలం విస్తీర్ణం",
    agroClimaticZone: "వ్యవసాయ-వాతావరణ జోన్",
    allServicesHeading: "అన్ని 16 మరుతం రైతు సేవలు",
    smartCropCalendar: "స్మార్ట్ పంట క్యాలెండర్",
    openCropCalendar: "స్మార్ట్ పంట క్యాలెండర్",
    todaysTasks: "నేటి వ్యవసాయ పనులు",
    upcomingActivities: "రాబోయే పంట పనులు",
    overdueActivities: "పెండింగ్ పనులు",
    upcomingHarvests: "రాబోయే కోతలు",
    cropGrowthProgress: "పంట పెరుగుదల పురోగతి",
    smartReminders: "స్మార్ట్ రిమైండర్లు",
    monthlyView: "నెలవారీ",
    weeklyView: "వారపు",
    seasonalView: "సీజనల్",
    cropWiseView: "పంట వారీగా",
    stateWiseView: "రాష్ట్రం వారీగా",
    districtWiseView: "జిల్లా వారీగా",
    markCompleted: "పూర్తయింది",
    completedLabel: "పూర్తయింది",
    snoozeLabel: "వాయిదా",
  },
};

export function getTranslations(language?: string): UiTranslations {
  const lang = (language as PreferredLanguage) || "English";
  return {
    ...EN_LABELS,
    ...(TRANSLATIONS[lang] || {}),
  };
}
