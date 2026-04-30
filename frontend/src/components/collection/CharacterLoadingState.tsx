import { View } from 'react-native';

import { getPastelCardClassName } from '../../utils/collection/characterDisplay';

function CharacterLoadingState() {
  return (
    <View className="flex-row flex-wrap justify-between gap-y-5">
      {[0, 1, 2, 3].map((index) => (
        <View
          key={index}
          className="w-[48%] rounded-3xl border border-black/5 bg-white p-3 shadow-sm"
        >
          <View
            className={`aspect-square rounded-3xl ${getPastelCardClassName(index)}`}
          />
          <View className="mt-4 h-5 w-24 self-center rounded-full bg-black/10" />
        </View>
      ))}
    </View>
  );
}

export default CharacterLoadingState;
