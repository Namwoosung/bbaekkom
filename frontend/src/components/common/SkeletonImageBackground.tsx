import { useState, type ReactNode } from 'react';
import {
  ImageBackground,
  type ImageBackgroundProps,
  View,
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

  return (
    <ImageBackground
      {...props}
      onLoadEnd={() => {
        setIsLoaded(true);
        onLoadEnd?.();
      }}
    >
      {!isLoaded ? (
        <View pointerEvents="none" className="absolute inset-0">
          {placeholder}
        </View>
      ) : null}
      {children}
    </ImageBackground>
  );
}

export default SkeletonImageBackground;
