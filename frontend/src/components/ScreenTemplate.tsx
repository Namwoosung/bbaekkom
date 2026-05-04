import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';

type ScreenTemplateProps = {
  title: string;
  description: string;
  accentClassName: string;
  children?: ReactNode;
};

function ScreenTemplate({
  title,
  description,
  accentClassName,
  children,
}: ScreenTemplateProps) {
  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="px-6 pt-8 pb-8"
      showsVerticalScrollIndicator={false}
    >
      <View className={`rounded-[28px] p-6 ${accentClassName}`}>
        <Text className="font-extrabold text-3xl text-black">{title}</Text>
        <Text className="mt-3 font-regular text-base leading-6 text-black/70">
          {description}
        </Text>
      </View>
      <View className="mt-6 rounded-[28px] bg-white p-6">{children}</View>
    </ScrollView>
  );
}

export default ScreenTemplate;
