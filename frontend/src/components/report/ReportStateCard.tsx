import { Text, View } from 'react-native';
import CupAvatar from './CupAvatar';

type ReportStateCardProps = {
  title: string;
  description: string;
  tone?: 'default' | 'error';
};

function ReportStateCard({
  title,
  description,
  tone = 'default',
}: ReportStateCardProps) {
  const titleColor = tone === 'error' ? 'text-error' : 'text-black';

  return (
    <View className="mt-5 items-center rounded-3xl bg-white px-5 py-10 shadow-sm">
      <CupAvatar size={92} />
      <Text
        className={`mt-5 text-center font-extrabold text-2xl ${titleColor}`}
      >
        {title}
      </Text>
      <Text className="mt-3 text-center font-bold text-base leading-6 text-black/50">
        {description}
      </Text>
    </View>
  );
}

export default ReportStateCard;
