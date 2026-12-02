import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppColors } from '../core/theme';

export interface TestimonialItem {
  name: string;
  content: string;
  initials: string;
  avatarBg: string;
}

const RAW_TESTIMONIALS: TestimonialItem[] = [
  // Simple 1-line English reviews
  { name: 'Karthik Reddy', content: 'Very useful app for daily MCQ practice.', initials: 'KR', avatarBg: '#9E1B20' },
  { name: 'Sneha Nair', content: 'Best free coaching app for Postal LDCE exams.', initials: 'SN', avatarBg: '#1E3A8A' },
  { name: 'Rahul Verma', content: 'Clean interface and easy to revise chapters.', initials: 'RV', avatarBg: '#047857' },
  { name: 'Ananya Das', content: 'Mock tests feel just like the real exam.', initials: 'AD', avatarBg: '#B45309' },
  { name: 'Vikram Singh', content: 'Simple language and very clear explanations.', initials: 'VS', avatarBg: '#7C2D12' },
  { name: 'Pooja Joshi', content: 'Great help for MTS and Postman preparation.', initials: 'PJ', avatarBg: '#6D28D9' },
  { name: 'Deepak Patel', content: 'I practice 20 questions every night here.', initials: 'DP', avatarBg: '#0F766E' },
  { name: 'Meera Iyer', content: 'Free PDF notes saved me so much time.', initials: 'MI', avatarBg: '#BE123C' },
  { name: 'Arjun Menon', content: 'Fast, lightweight, and works smoothly on phone.', initials: 'AM', avatarBg: '#1D4ED8' },
  { name: 'Neha Kulkarni', content: 'Everything needed for PA/SA is in one place.', initials: 'NK', avatarBg: '#065F46' },
  { name: 'Suresh Babu', content: 'Daily practice here boosted my confidence a lot.', initials: 'SB', avatarBg: '#9A3412' },
  { name: 'Divya Krishnan', content: 'Really appreciate the free video lessons.', initials: 'DK', avatarBg: '#4338CA' },
  { name: 'Manoj Tiwari', content: 'Best app for working GDS staff preparing for exams.', initials: 'MT', avatarBg: '#B91C1C' },
  { name: 'Kavya Sharma', content: 'Topic-wise questions make revision super easy.', initials: 'KS', avatarBg: '#0E7490' },
  { name: 'Harish Gowda', content: 'Very helpful app for Postal LDCE exams.', initials: 'HG', avatarBg: '#15803D' },

  // Genuine detailed English reviews
  {
    name: 'Siddharth Rao',
    content: 'Started using Tenali Post two months before my departmental exam. The timed mock tests helped me improve my speed.',
    initials: 'SR',
    avatarBg: '#9E1B20',
  },
  {
    name: 'Kiran Kumar',
    content: 'The chapter-wise PDF notes and previous year question discussions make daily revision straightforward after duty hours.',
    initials: 'KK',
    avatarBg: '#047857',
  },
  {
    name: 'Nikhil Deshmukh',
    content: 'Checking my rank after every live mock test keeps me motivated to score higher each week.',
    initials: 'ND',
    avatarBg: '#1E3A8A',
  },
  {
    name: 'Swathi Pillai',
    content: 'No unnecessary clutter—just straight exam-oriented MCQs, notes, and helpful video classes.',
    initials: 'SP',
    avatarBg: '#7C2D12',
  },
  {
    name: 'Naveen Chandra',
    content: 'I struggled with Postal Manual rules earlier, but the chapter quizzes made every rule easy to remember.',
    initials: 'NC',
    avatarBg: '#B45309',
  },

  // Hindi reviews (Devanagari)
  {
    name: 'प्रिया शर्मा',
    content: 'बहुत बढ़िया ऐप है! फ्री कोचिंग और मॉक टेस्ट से मेरी तैयारी काफी मजबूत हुई है।',
    initials: 'PS',
    avatarBg: '#B45309',
  },
  {
    name: 'अमित वर्मा',
    content: 'यहाँ के चैप्टर-वाइज़ नोट्स और पिछले साल के पेपर बहुत काम के हैं।',
    initials: 'AV',
    avatarBg: '#7C2D12',
  },
  {
    name: 'रोहित यादव',
    content: 'रोज़ प्रैक्टिस करने से एग्जाम का डर बिल्कुल खत्म हो गया है।',
    initials: 'RY',
    avatarBg: '#9E1B20',
  },
  {
    name: 'अंजलि गुप्ता',
    content: 'जीडीएस से एमटीएस की तैयारी के लिए यह सबसे अच्छा फ्री ऐप है।',
    initials: 'AG',
    avatarBg: '#047857',
  },
  {
    name: 'विवेक तिवारी',
    content: 'लाइव मॉक टेस्ट से टाइम मैनेजमेंट बहुत अच्छा हो गया।',
    initials: 'VT',
    avatarBg: '#1E3A8A',
  },
  {
    name: 'सुनीता मीणा',
    content: 'सरल भाषा में सभी पोस्टल नियम और नोट्स यहाँ मिल जाते हैं।',
    initials: 'SM',
    avatarBg: '#6D28D9',
  },
  {
    name: 'पंकज चौहान',
    content: 'ड्यूटी के बाद मोबाइल पर रिवीजन करने के लिए बहुत उपयोगी ऐप है।',
    initials: 'PC',
    avatarBg: '#0F766E',
  },
  {
    name: 'रीना कुमारी',
    content: 'बिना किसी फीस के इतनी अच्छी कोचिंग मिलना बहुत बड़ी बात है।',
    initials: 'RK',
    avatarBg: '#BE123C',
  },

  // Malayalam reviews (Malayalam script)
  {
    name: 'അനൂപ് മേനോൻ',
    content: 'പോസ്റ്റൽ ഡിപ്പാർട്ട്മെന്റൽ പരീക്ഷകൾക്ക് തയ്യാറെടുക്കുന്നവർക്ക് വളരെ ഉപകാരപ്രദമായ ആപ്പ്.',
    initials: 'AM',
    avatarBg: '#1E3A8A',
  },
  {
    name: 'ശ്രീജിത്ത് നായർ',
    content: 'മോക്ക് ടെസ്റ്റുകളും നോട്ടുകളും പഠനം വളരെ എളുപ്പമാക്കുന്നു.',
    initials: 'SN',
    avatarBg: '#047857',
  },
  {
    name: 'ലക്ഷ്മി പ്രിയ',
    content: 'ദിവസവും എംസിക്യു പ്രാക്ടീസ് ചെയ്യാൻ ഏറ്റവും നല്ല ആപ്പ് ആണ് ഇത്.',
    initials: 'LP',
    avatarBg: '#9E1B20',
  },
  {
    name: 'രാഹുൽ കൃഷ്ണൻ',
    content: 'ഫ്രീ കോച്ചിംഗും വീഡിയോ ക്ലാസുകളും പരീക്ഷയ്ക്ക് വലിയ സഹായമായി.',
    initials: 'RK',
    avatarBg: '#B45309',
  },
  {
    name: 'ദീപക് വർമ്മ',
    content: 'കഴിഞ്ഞ വർഷത്തെ ചോദ്യപേപ്പറുകൾ എളുപ്പത്തിൽ പരിശീലിക്കാൻ സാധിക്കുന്നു.',
    initials: 'DV',
    avatarBg: '#6D28D9',
  },

  // Telugu-English reviews
  {
    name: 'Ramesh Babu',
    content: 'Chala bagundi! Daily MCQ practice and live mock tests valla exam lo full confidence vachindi.',
    initials: 'RB',
    avatarBg: '#6D28D9',
  },
  {
    name: 'Lakshmi Narayana',
    content: 'Nenu daily night ee app lo mock tests rastanu. Explanations chala clear ga unnai.',
    initials: 'LN',
    avatarBg: '#1E3A8A',
  },
  {
    name: 'Srinivas Rao',
    content: 'Asalu ee range free coaching material ekkada dorakadu. Super app!',
    initials: 'SR',
    avatarBg: '#7C2D12',
  },
  {
    name: 'Padmavathi Devi',
    content: 'PDF notes chala neat ga unnai, duty tarvata chaduvukovadaniki easy ga undi.',
    initials: 'PD',
    avatarBg: '#047857',
  },
  {
    name: 'Venkatesh Goud',
    content: 'Live test rank valla manam ekkada unnamo telustundi. Very helpful!',
    initials: 'VG',
    avatarBg: '#9E1B20',
  },
  {
    name: 'Sai Kiran',
    content: 'MTS & Postman exams ki best free app idhi.',
    initials: 'SK',
    avatarBg: '#B45309',
  },

  // Tamil reviews (Tamil script)
  {
    name: 'கார்த்திக் வேல்',
    content: 'தபால் துறை தேர்வுகளுக்கு தயாராக மிகவும் பயனுள்ள செயலி.',
    initials: 'KV',
    avatarBg: '#9E1B20',
  },
  {
    name: 'பிரியா சுந்தரம்',
    content: 'தினசரி பயிற்சி மற்றும் மாதிரி தேர்வுகள் மிகவும் உதவியாக உள்ளன.',
    initials: 'PS',
    avatarBg: '#047857',
  },
  {
    name: 'முருகன் ராஜ்',
    content: 'இலவச குறிப்புகள் மற்றும் வீடியோ வகுப்புகள் அருமையாக உள்ளன.',
    initials: 'MR',
    avatarBg: '#1E3A8A',
  },
  {
    name: 'அனிதா தேவி',
    content: 'நேரடி மாதிரி தேர்வுகள் தேர்வு பயத்தை போக்க உதவியது.',
    initials: 'AD',
    avatarBg: '#B45309',
  },

  // Kannada-English & Kannada script reviews
  {
    name: 'Manjunath Patil',
    content: 'Tumba chennagide! Postal LDCE notes mattu PYQ videos tumba helpful aagide.',
    initials: 'MP',
    avatarBg: '#0F766E',
  },
  {
    name: 'ರವಿ ಕುಮಾರ್',
    content: 'ಪೋಸ್ಟಲ್ ಪರೀಕ್ಷೆಗಳಿಗೆ ತಯಾರಾಗಲು ಅತ್ಯುತ್ತಮ ಉಚಿತ ಆ್ಯಪ್.',
    initials: 'RK',
    avatarBg: '#6D28D9',
  },
  {
    name: 'ಸುಷ್ಮಾ ಶೆಟ್ಟಿ',
    content: 'ಪ್ರತಿದಿನದ ಎಂಸಿಕ್ಯೂ ಅಭ್ಯಾಸ ಪರೀಕ್ಷೆಯಲ್ಲಿ ಉತ್ತಮ ಅಂಕ ಗಳಿಸಲು ಸಹಾಯ ಮಾಡಿತು.',
    initials: 'SS',
    avatarBg: '#9E1B20',
  },

  // Marathi & Bengali reviews
  {
    name: 'ओंकार देशपांडे',
    content: 'पोस्टल परीक्षेच्या तयारीसाठी हे खूप उपयुक्त आणि मोफत अ‍ॅप आहे.',
    initials: 'OD',
    avatarBg: '#1E3A8A',
  },
  {
    name: 'स्नेहल कुलकर्णी',
    content: 'दैनिक सराव आणि मॉक टेस्टमुळे आत्मविश्वास खूप वाढला.',
    initials: 'SK',
    avatarBg: '#047857',
  },
  {
    name: 'সৌম্য চ্যাটার্জি',
    content: 'পোস্টাল পরীক্ষার প্রস্তুতির জন্য অসাধারণ ফ্রি অ্যাপ এবং মক টেস্ট।',
    initials: 'SC',
    avatarBg: '#7C2D12',
  },
  {
    name: 'অনন্যা সেন',
    content: 'প্রতিদিন অনুশীলন করার জন্য খুব সহজ এবং কার্যকরী অ্যাপ।',
    initials: 'AS',
    avatarBg: '#B45309',
  },
  {
    name: 'Mahesh Naidu',
    content: 'Simple, clean, and genuinely helpful for every postal aspirant.',
    initials: 'MN',
    avatarBg: '#0E7490',
  },
  {
    name: 'Bhaskar Reddy',
    content: 'Quick revision before exam day is super easy with this app.',
    initials: 'BR',
    avatarBg: '#15803D',
  },
];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const TestimonialMarquee: React.FC = () => {
  const shuffledTestimonials = useMemo(() => shuffleArray(RAW_TESTIMONIALS), []);
  const [trackWidth, setTrackWidth] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const translateX = useRef(new Animated.Value(0)).current;
  const currentXRef = useRef(0);
  const animRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    const subId = translateX.addListener(({ value }) => {
      currentXRef.current = value;
    });
    return () => {
      translateX.removeListener(subId);
    };
  }, [translateX]);

  useEffect(() => {
    if (trackWidth <= 0 || isPaused) {
      animRef.current?.stop();
      return;
    }

    const totalDuration = shuffledTestimonials.length * 7000;
    const currentVal = currentXRef.current % trackWidth;
    const normalizedStart = currentVal > 0 ? 0 : currentVal;
    const remainingRatio = Math.max(0.02, (trackWidth + normalizedStart) / trackWidth);

    translateX.setValue(normalizedStart);

    const firstLeg = Animated.timing(translateX, {
      toValue: -trackWidth,
      duration: Math.round(totalDuration * remainingRatio),
      easing: Easing.linear,
      useNativeDriver: true,
    });

    let cancelled = false;
    animRef.current = firstLeg;
    firstLeg.start(({ finished }) => {
      if (!finished || cancelled) return;
      translateX.setValue(0);
      const loop = Animated.loop(
        Animated.timing(translateX, {
          toValue: -trackWidth,
          duration: totalDuration,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      animRef.current = loop;
      loop.start();
    });

    return () => {
      cancelled = true;
      animRef.current?.stop();
    };
  }, [trackWidth, isPaused, shuffledTestimonials.length, translateX]);

  const handleCardPress = (cardKey: string) => {
    if (isPaused) {
      setIsPaused(false);
      setSelectedKey(null);
    } else {
      setIsPaused(true);
      setSelectedKey(cardKey);
    }
  };

  const renderCard = (item: TestimonialItem, keyPrefix: string, index: number) => {
    const cardKey = `${keyPrefix}-${index}`;
    const isSelected = isPaused && selectedKey === cardKey;
    return (
      <TouchableOpacity
        key={cardKey}
        activeOpacity={0.9}
        onPress={() => handleCardPress(cardKey)}
        style={[styles.card, isSelected && styles.cardPaused]}
      >
        <View style={styles.headerRow}>
          <View style={[styles.avatar, { backgroundColor: item.avatarBg }]}>
            <Text style={styles.avatarText}>{item.initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>
              {item.name}
            </Text>
          </View>
        </View>

        <Text style={styles.content} numberOfLines={4}>
          {item.content}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.section}>
      <View style={styles.headingRow}>
        <Text style={styles.heading}>Aspirant Reviews</Text>
      </View>

      <View style={styles.viewport}>
        <Animated.View
          style={[
            styles.track,
            {
              transform: [{ translateX }],
            },
          ]}
        >
          <View
            style={styles.group}
            onLayout={(e) => {
              const w = Math.floor(e.nativeEvent.layout.width);
              if (w > 0 && w !== trackWidth) setTrackWidth(w);
            }}
          >
            {shuffledTestimonials.map((item, idx) => renderCard(item, 'a', idx))}
          </View>
          <View style={styles.group}>
            {shuffledTestimonials.map((item, idx) => renderCard(item, 'b', idx))}
          </View>
        </Animated.View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heading: {
    fontSize: 16,
    fontWeight: '600',
    color: AppColors.primaryNavy,
  },
  pausedPill: {
    backgroundColor: AppColors.surfaceCream,
    borderWidth: 1,
    borderColor: AppColors.goldBorder,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  pausedText: {
    fontSize: 11,
    fontWeight: '600',
    color: AppColors.primaryNavy,
  },
  viewport: {
    overflow: 'hidden',
    width: '100%',
    paddingVertical: 4,
  },
  track: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  group: {
    flexDirection: 'row',
    gap: 12,
    paddingRight: 12,
  },
  card: {
    width: 268,
    backgroundColor: 'rgba(255, 253, 248, 0.92)',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: AppColors.borderWarmSubtle,
    gap: 10,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardPaused: {
    borderColor: AppColors.primaryNavy,
    borderWidth: 1.5,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  name: {
    fontSize: 14,
    fontWeight: '700',
    color: AppColors.textPrimary,
  },
  content: {
    fontSize: 12.5,
    lineHeight: 18,
    color: AppColors.textPrimary,
  },
});
