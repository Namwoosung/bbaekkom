import { useEffect, useRef, useState } from 'react';
import {
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { saveShouldHideCaptureGuide } from '../services/captureGuidePreference';

type ObjectCaptureGuideModalProps = {
  visible: boolean;
  onCameraPress: () => void;
  onClose: () => void;
  onUploadPress: () => void;
};

const GUIDE_ITEMS = [
  {
    title: '사물 하나만 찍기',
    description: '만들고 싶은 물건만 화면에 보이게 해주세요.',
    icon: 'single',
  },
  {
    title: '배경은 단순하게',
    description: '무늬가 적은 바닥이나 책상 위에 올려두면 좋아요.',
    icon: 'background',
  },
  {
    title: '가운데에 크게 놓기',
    description: '사물이 잘리지 않게 중앙에 맞춰 찍어주세요.',
    icon: 'center',
  },
] as const;

function ObjectCaptureGuideModal({
  visible,
  onCameraPress,
  onClose,
  onUploadPress,
}: ObjectCaptureGuideModalProps) {
  const [currentPage, setCurrentPage] = useState(0);
  const [hideGuide, setHideGuide] = useState(false);
  const scrollViewRef = useRef<ScrollView | null>(null);
  const { width } = useWindowDimensions();
  const pageWidth = Math.max(280, width - 40);
  const isLastPage = currentPage === GUIDE_ITEMS.length - 1;

  useEffect(() => {
    if (!visible) {
      setCurrentPage(0);
      setHideGuide(false);
      scrollViewRef.current?.scrollTo({ x: 0, animated: false });
    }
  }, [visible]);

  const handleScrollEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    const nextPage = Math.round(event.nativeEvent.contentOffset.x / pageWidth);
    setCurrentPage(Math.min(GUIDE_ITEMS.length - 1, Math.max(0, nextPage)));
  };

  const handleNextPress = () => {
    const nextPage = Math.min(GUIDE_ITEMS.length - 1, currentPage + 1);
    scrollViewRef.current?.scrollTo({
      x: nextPage * pageWidth,
      animated: true,
    });
    setCurrentPage(nextPage);
  };

  const handleHideGuidePress = () => {
    const nextValue = !hideGuide;
    setHideGuide(nextValue);
    saveShouldHideCaptureGuide(nextValue).catch(() => undefined);
  };

  const handleClosePress = () => {
    if (hideGuide) {
      saveShouldHideCaptureGuide(true).catch(() => undefined);
    }
    onClose();
  };

  const handleCameraPress = () => {
    onCameraPress();
  };

  const handleUploadPress = () => {
    onUploadPress();
  };

  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      transparent
      visible={visible}
    >
      <View className="flex-1 justify-center bg-black/35 px-5">
        <View className="rounded-3xl bg-background-base pb-7 pt-7">
          <Pressable
            accessibilityLabel="촬영 가이드 닫기"
            accessibilityRole="button"
            className="absolute right-4 top-4 z-10 h-10 w-10 items-center justify-center rounded-full bg-white"
            onPress={handleClosePress}
          >
            <Text className="font-extrabold text-2xl leading-8 text-black">
              ×
            </Text>
          </Pressable>

          <View className="items-center">
            <View className="h-20 w-20 items-center justify-center rounded-full bg-primary">
              <CameraGuideIcon />
            </View>
            <Text className="mt-5 text-center font-extrabold text-2xl leading-8 text-black">
              사물 친구 사진을 찍기 전에
            </Text>
            <Text className="mt-2 text-center font-bold text-sm leading-6 text-black/50">
              사물이 또렷할수록 더 예쁜 친구를 만들 수 있어요.
            </Text>
          </View>

          <ScrollView
            ref={scrollViewRef}
            className="mt-7"
            horizontal
            onMomentumScrollEnd={handleScrollEnd}
            pagingEnabled
            scrollEventThrottle={16}
            showsHorizontalScrollIndicator={false}
          >
            {GUIDE_ITEMS.map((item, index) => (
              <View
                key={item.title}
                style={{ width: pageWidth }}
                className="px-3"
              >
                <GuideSlide
                  description={item.description}
                  icon={item.icon}
                  index={index + 1}
                  isLast={index === GUIDE_ITEMS.length - 1}
                  onCameraPress={handleCameraPress}
                  onClosePress={handleClosePress}
                  onUploadPress={handleUploadPress}
                  title={item.title}
                />
              </View>
            ))}
          </ScrollView>

          <View className="mt-3 flex-row justify-center gap-2">
            {GUIDE_ITEMS.map((item, index) => (
              <View
                key={item.title}
                className={`h-2 rounded-full ${
                  index === currentPage ? 'w-7 bg-black' : 'w-2 bg-zinc-300'
                }`}
              />
            ))}
          </View>

          {!isLastPage ? (
            <View className="mt-5 px-6">
              <GuideActionButton
                label="다음"
                onPress={handleNextPress}
                variant="primary"
              />
            </View>
          ) : null}

          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: hideGuide }}
            className="mt-4 flex-row items-center self-center"
            onPress={handleHideGuidePress}
          >
            <View
              className={`h-6 w-6 items-center justify-center rounded-md border-2 ${
                hideGuide ? 'border-black bg-primary' : 'border-zinc-300 bg-white'
              }`}
            >
              {hideGuide ? (
                <Text className="font-extrabold text-sm text-black">✓</Text>
              ) : null}
            </View>
            <Text className="ml-2 font-bold text-sm text-black/55">
              다시 보지 않기
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function GuideSlide({
  description,
  icon,
  index,
  isLast,
  onCameraPress,
  onClosePress,
  onUploadPress,
  title,
}: {
  description: string;
  icon: (typeof GUIDE_ITEMS)[number]['icon'];
  index: number;
  isLast: boolean;
  onCameraPress: () => void;
  onClosePress: () => void;
  onUploadPress: () => void;
  title: string;
}) {
  return (
    <View className="min-h-56 items-center justify-center rounded-2xl border-2 border-zinc-200 bg-white px-6 py-7">
      <View className="h-24 w-24 items-center justify-center rounded-3xl bg-background-base">
        <GuideIcon type={icon} />
      </View>
      <View className="mt-6 items-center">
        <Text className="text-center font-extrabold text-2xl leading-8 text-black">
          {index}. {title}
        </Text>
        <Text className="mt-3 text-center font-bold text-base leading-7 text-black/45">
          {description}
        </Text>
      </View>

      {isLast ? (
        <View className="mt-7 w-full gap-3">
          <GuideActionButton
            label="사진 촬영하기"
            onPress={onCameraPress}
            variant="primary"
          />
          <GuideActionButton
            label="이미지 업로드"
            onPress={onUploadPress}
            variant="secondary"
          />
          <GuideActionButton
            label="다음에 할게요"
            onPress={onClosePress}
            variant="muted"
          />
        </View>
      ) : null}
    </View>
  );
}

function GuideActionButton({
  label,
  onPress,
  variant,
}: {
  label: string;
  onPress: () => void;
  variant: 'primary' | 'secondary' | 'muted';
}) {
  const isPrimary = variant === 'primary';
  const isSecondary = variant === 'secondary';

  return (
    <Pressable accessibilityRole="button" onPress={onPress}>
      {({ pressed }) => (
        <View
          className={`items-center rounded-2xl py-4 ${
            isPrimary
              ? pressed
                ? 'bg-button-yellowPressed'
                : 'bg-primary'
              : isSecondary
                ? pressed
                  ? 'bg-zinc-200'
                  : 'bg-white'
              : pressed
                ? 'bg-zinc-300'
                : 'bg-zinc-100'
          }`}
        >
          <Text className="font-extrabold text-base text-black">{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

function CameraGuideIcon() {
  return (
    <Svg width={48} height={42} viewBox="0 0 48 42" fill="none">
      <Path
        d="M14 8C15 4 19 2 23 2H27C31 2 35 4 36 8L39 9C43 10 45 13 46 17C47 23 47 29 46 34C45 38 42 40 38 40H10C6 40 3 38 2 34C1 29 1 23 2 17C3 13 5 10 9 9L14 8Z"
        fill="black"
      />
      <Circle cx={24} cy={25} r={11} fill="white" />
      <Circle cx={24} cy={25} r={6} fill="black" />
    </Svg>
  );
}

function GuideIcon({ type }: { type: (typeof GUIDE_ITEMS)[number]['icon'] }) {
  if (type === 'single') {
    return (
      <Svg width={34} height={34} viewBox="0 0 34 34" fill="none">
        <Circle cx={17} cy={17} r={12} fill="#FACC15" />
        <Circle cx={17} cy={17} r={7} fill="black" />
      </Svg>
    );
  }

  if (type === 'background') {
    return (
      <Svg width={34} height={34} viewBox="0 0 34 34" fill="none">
        <Rect x={5} y={7} width={24} height={20} rx={4} fill="#E5E7EB" />
        <Path
          d="M9 23H25"
          stroke="black"
          strokeWidth={3}
          strokeLinecap="round"
        />
        <Circle cx={17} cy={15} r={5} fill="#FACC15" />
      </Svg>
    );
  }

  return (
    <Svg width={34} height={34} viewBox="0 0 34 34" fill="none">
      <Path d="M17 5V11" stroke="black" strokeWidth={3} strokeLinecap="round" />
      <Path
        d="M17 23V29"
        stroke="black"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Path d="M5 17H11" stroke="black" strokeWidth={3} strokeLinecap="round" />
      <Path
        d="M23 17H29"
        stroke="black"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Circle
        cx={17}
        cy={17}
        r={6}
        fill="#FACC15"
        stroke="black"
        strokeWidth={2}
      />
    </Svg>
  );
}

export default ObjectCaptureGuideModal;
