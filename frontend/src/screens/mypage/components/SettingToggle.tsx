import { Pressable, View } from 'react-native';

type SettingToggleProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
};

function SettingToggle({ value, onValueChange }: SettingToggleProps) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      className={`h-10 w-20 justify-center rounded-full px-1 ${
        value ? 'items-end bg-primary' : 'items-start bg-background-gray'
      }`}
      onPress={() => onValueChange(!value)}
    >
      <View className="h-8 w-8 rounded-full bg-white" />
    </Pressable>
  );
}

export default SettingToggle;
