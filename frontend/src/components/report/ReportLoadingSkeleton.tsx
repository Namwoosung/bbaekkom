import { View } from 'react-native';

function SkeletonBlock({ className }: { className: string }) {
  return <View className={`bg-background-base ${className}`} />;
}

function SkeletonBar({ className }: { className: string }) {
  return <View className={`bg-background-gray ${className}`} />;
}

export function ReportOverviewLoadingSkeleton() {
  return (
    <View>
      <View className="-mx-2 px-1 py-2">
        <View className="mb-6 flex-row items-center justify-between">
          <SkeletonBlock className="h-14 w-14 rounded-full" />
          <SkeletonBar className="h-9 w-16 rounded-full" />
          <SkeletonBlock className="h-14 w-14 rounded-full" />
        </View>

        <View className="mb-4 flex-row">
          {[0, 1, 2, 3, 4, 5, 6].map((item) => (
            <View key={item} className="flex-1 items-center">
              <SkeletonBar className="h-4 w-5 rounded-full" />
            </View>
          ))}
        </View>

        <View className="gap-3">
          {[0, 1, 2, 3, 4].map((row) => (
            <View key={row} className="flex-row">
              {[0, 1, 2, 3, 4, 5, 6].map((column) => {
                const isSelected = row === 1 && column === 5;

                return (
                  <View
                    key={`${row}-${column}`}
                    className="flex-1 items-center p-0.5"
                  >
                    <SkeletonBlock
                      className={`h-14 w-14 ${
                        isSelected ? 'rounded-2xl' : 'rounded-full'
                      }`}
                    />
                  </View>
                );
              })}
            </View>
          ))}
        </View>

        <View className="mt-5 flex-row items-center justify-center gap-4">
          <View className="flex-row items-center">
            <SkeletonBlock className="h-3 w-3 rounded-full" />
            <SkeletonBar className="ml-1.5 h-4 w-16 rounded-full" />
          </View>
          <View className="flex-row items-center">
            <SkeletonBlock className="h-3 w-3 rounded-full" />
            <SkeletonBar className="ml-1.5 h-4 w-16 rounded-full" />
          </View>
        </View>
      </View>

      <View className="mt-5 rounded-3xl bg-white px-5 py-5 shadow-sm">
        <View className="h-10 flex-row items-center justify-between">
          <SkeletonBar className="h-5 w-20 rounded-full" />
          <SkeletonBlock className="h-10 w-14 rounded-full" />
        </View>

        <View className="mt-5">
          <View className="border-b border-black/5 pb-3">
            <SkeletonBar className="h-5 w-28 rounded-full" />
          </View>
          <View className="mt-5 flex-row items-center">
            <SkeletonBlock className="h-14 w-14 rounded-full" />
            <View className="ml-3 flex-1">
              <SkeletonBar className="h-6 w-48 rounded-full" />
              <SkeletonBar className="mt-2 h-4 w-32 rounded-full" />
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

export function ReportListLoadingSkeleton() {
  return (
    <View className="mt-5 min-h-56 justify-center">
      <View className="gap-5">
        <View className="border-b border-black/5 pb-3">
          <SkeletonBar className="h-5 w-28 rounded-full" />
        </View>

        <View className="flex-row items-center">
          <SkeletonBlock className="h-14 w-14 rounded-full" />
          <View className="ml-3 flex-1">
            <SkeletonBar className="h-6 w-48 rounded-full" />
            <SkeletonBar className="mt-2 h-4 w-32 rounded-full" />
          </View>
        </View>
      </View>
    </View>
  );
}

export function ReportDetailLoadingSkeleton() {
  return (
    <View>
      <View className="items-center pt-2">
        <SkeletonBlock className="h-44 w-44 rounded-full" />
        <SkeletonBar className="mt-4 h-7 w-24 rounded-full" />
        <SkeletonBar className="mt-2 h-5 w-32 rounded-full" />
      </View>

      <View className="mt-8 rounded-t-[32px] bg-white px-6 py-8 shadow-sm">
        <View className="flex-row items-center">
          <SkeletonBlock className="h-9 w-9 rounded-full" />
          <SkeletonBar className="ml-3 h-8 w-40 rounded-full" />
        </View>

        <View className="mt-5 min-h-[160px] rounded-2xl border border-black/10 bg-white px-4 py-5">
          <SkeletonBar className="h-4 w-full rounded-full" />
          <SkeletonBar className="mt-3 h-4 w-full rounded-full" />
          <SkeletonBar className="mt-3 h-4 w-4/5 rounded-full" />
          <SkeletonBar className="mt-3 h-4 w-2/3 rounded-full" />
        </View>

        <View className="mt-8 flex-row items-center">
          <SkeletonBlock className="h-9 w-9 rounded-full" />
          <SkeletonBar className="ml-3 h-8 w-40 rounded-full" />
        </View>
      </View>
    </View>
  );
}

export function WeeklyReportLoadingSkeleton() {
  return (
    <View className="gap-5">
      <SkeletonBar className="mx-auto h-6 w-48 rounded-full" />

      <View className="rounded-3xl bg-white px-5 py-5 shadow-sm">
        <View className="flex-row flex-wrap">
          {[0, 1, 2, 3].map((item) => (
            <View key={item} className="w-1/2 items-center py-5">
              <SkeletonBar className="h-4 w-20 rounded-full" />
              <SkeletonBar className="mt-3 h-6 w-24 rounded-full" />
            </View>
          ))}
        </View>
      </View>

      {[0, 1, 2].map((item) => (
        <View key={item} className="rounded-3xl bg-white px-5 py-5 shadow-sm">
          <SkeletonBar className="h-6 w-36 rounded-full" />
          <SkeletonBar className="mt-3 h-4 w-48 rounded-full" />
          <SkeletonBlock className="mt-5 h-32 rounded-3xl" />
        </View>
      ))}
    </View>
  );
}

export function ChatMessagesLoadingSkeleton() {
  return (
    <View className="px-6 py-6">
      <View className="self-start rounded-3xl rounded-tl-sm bg-white px-5 py-4 shadow-sm">
        <SkeletonBar className="h-4 w-44 rounded-full" />
        <SkeletonBar className="mt-3 h-4 w-32 rounded-full" />
      </View>

      <View className="mt-4 self-end rounded-3xl rounded-tr-sm bg-background-yellow px-5 py-4 shadow-sm">
        <SkeletonBar className="h-4 w-36 rounded-full" />
      </View>

      <View className="mt-4 self-start rounded-3xl rounded-tl-sm bg-white px-5 py-4 shadow-sm">
        <SkeletonBar className="h-4 w-52 rounded-full" />
        <SkeletonBar className="mt-3 h-4 w-40 rounded-full" />
      </View>
    </View>
  );
}
