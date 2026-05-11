import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  ImageBackground,
  type ImageBackgroundProps,
} from 'react-native';

type SkeletonImageBackgroundProps = ImageBackgroundProps & {
  placeholder: ReactNode;
};

function SkeletonImageBackground({
  children,
  onLoadEnd,
  placeholder,
  ...props
}: SkeletonImageBackgroundProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const pulseOpacity = useRef(new Animated.Value(0.72)).current;

  useEffect(() => {
    if (isLoaded) {
      return;
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseOpacity, {
          duration: 900,
          toValue: 1,
          useNativeDriver: true,
        }),
        Animated.timing(pulseOpacity, {
          duration: 900,
          toValue: 0.72,
          useNativeDriver: true,
        }),
      ]),
    );

    animation.start();

    return () => {
      animation.stop();
    };
  }, [isLoaded, pulseOpacity]);

  return (
    <ImageBackground
      {...props}
      onLoadEnd={() => {
        setIsLoaded(true);
        onLoadEnd?.();
      }}
    >
      {!isLoaded ? (
        <Animated.View
          pointerEvents="none"
          className="absolute inset-0"
          style={{ opacity: pulseOpacity }}
        >
          {placeholder}
        </Animated.View>
      ) : null}
      {children}
    </ImageBackground>
  );
}

export default SkeletonImageBackground;
