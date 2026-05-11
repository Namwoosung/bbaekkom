import { Text, View } from 'react-native';
import CupCharacter from '../../assets/images/collection/CupCharacter';
import type { ReportStateCardProps } from '../../types/report';

function ReportStateCard({
  title,
  description,
  tone = 'default',
}: ReportStateCardProps) {
  const titleColor = tone === 'error' ? 'text-error' : 'text-black';

  return (
    <View className="mt-5 items-center rounded-3xl bg-white px-5 py-10 shadow-sm">
      <CupCharacter size={92} />
      <Text
        className={`mt-5 text-center text-2xl font-extrabold ${titleColor}`}
      >
        {title}
      </Text>
      <Text className="mt-3 text-center text-base font-bold leading-6 text-black/50">
        {description}
      </Text>
    </View>
  );
}

export default ReportStateCard;
