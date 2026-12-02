import React from 'react';
import { Image, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { AppColors } from '../core/theme';

export interface SocialLinkItem {
  id: 'whatsapp' | 'telegram' | 'youtube';
  label: string;
  url: string;
}

interface Props {
  year?: number;
  description?: string;
  socials?: SocialLinkItem[];
}

const LIGHT_RED = '#EF4444';

export const WordmarkFooter: React.FC<Props> = ({
  year = 2027,
  description,
  socials = [],
}) => {
  const renderSocialIcon = (id: SocialLinkItem['id']) => {
    if (id === 'whatsapp') {
      return <Ionicons name="logo-whatsapp" size={21} color="#FFFFFF" />;
    }
    if (id === 'telegram') {
      return (
        <FontAwesome5
          name="telegram-plane"
          size={19}
          color="#FFFFFF"
          style={{ marginRight: 2 }}
        />
      );
    }
    return <Ionicons name="logo-youtube" size={21} color="#FFFFFF" />;
  };

  const getSocialBg = (id: SocialLinkItem['id']) => {
    if (id === 'whatsapp') return '#25D366';
    if (id === 'telegram') return '#0088CC';
    return '#FF0000';
  };

  return (
    <View style={styles.container}>
      {/* Top Logo + Wordmark + Description */}
      <View style={styles.brandBlock}>
        <View style={styles.wordmarkRow}>
          <View style={styles.logoWrap}>
            <Image
              source={require('../../assets/images/tenali_post_logo.png')}
              style={styles.logo}
              resizeMode="cover"
            />
          </View>
          <Text style={styles.wordmark}>
            <Text style={styles.wordmarkBig}>T</Text>
            <Text style={styles.wordmarkRest}>ENALI </Text>
            <Text style={styles.wordmarkBig}>P</Text>
            <Text style={styles.wordmarkRest}>OST</Text>
          </Text>
        </View>

        {description ? <Text style={styles.description}>{description}</Text> : null}
      </View>

      {/* Social Links: Centered Icon-only 3-app row */}
      {socials.length > 0 && (
        <View style={styles.socialRow}>
          {socials.map((item) => (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.85}
              accessibilityRole="link"
              accessibilityLabel={item.label}
              style={[styles.socialBtn, { backgroundColor: getSocialBg(item.id) }]}
              onPress={() => Linking.openURL(item.url).catch(() => {})}
            >
              {renderSocialIcon(item.id)}
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Copyright */}
      <View style={styles.metaRow}>
        <Text style={styles.metaText}>© {year} TENALI POST</Text>
      </View>

      {/* Large Fading Background Wordmark */}
      <View style={styles.giantWrap} pointerEvents="none">
        <Text style={styles.giantWordmark} numberOfLines={1} adjustsFontSizeToFit>
          <Text style={styles.giantBig}>T</Text>
          <Text style={styles.giantRest}>ENALI </Text>
          <Text style={styles.giantBig}>P</Text>
          <Text style={styles.giantRest}>OST</Text>
        </Text>
        <LinearGradient
          colors={['rgba(250, 247, 238, 0)', 'rgba(250, 247, 238, 0.92)']}
          style={styles.giantFade}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 12,
    paddingTop: 22,
    paddingHorizontal: 14,
    paddingBottom: 4,
    borderTopWidth: 1,
    borderTopColor: AppColors.borderWarmSubtle,
    backgroundColor: AppColors.bgWarm,
    overflow: 'hidden',
  },
  brandBlock: {
    gap: 8,
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#D4AF37',
    backgroundColor: AppColors.surfaceWhite,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  wordmark: {
    color: LIGHT_RED,
    letterSpacing: 1.2,
  },
  wordmarkBig: {
    fontSize: 28,
    fontWeight: '800',
    color: LIGHT_RED,
  },
  wordmarkRest: {
    fontSize: 21,
    fontWeight: '700',
    color: LIGHT_RED,
  },
  description: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
    color: '#1E293B',
    letterSpacing: 0.2,
  },
  socialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    marginTop: 18,
    width: '100%',
  },
  socialBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 3,
  },
  metaRow: {
    marginTop: 16,
    alignItems: 'center',
  },
  metaText: {
    fontSize: 11,
    fontWeight: '600',
    color: AppColors.textMuted,
    letterSpacing: 0.6,
  },
  giantWrap: {
    marginTop: 10,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  giantWordmark: {
    textAlign: 'center',
    color: 'rgba(239, 68, 68, 0.28)',
    letterSpacing: 1,
  },
  giantBig: {
    fontSize: 52,
    fontWeight: '800',
  },
  giantRest: {
    fontSize: 40,
    fontWeight: '700',
  },
  giantFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '65%',
  },
});
