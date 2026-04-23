# Design Guide

## Core Rules

1. Use `primary` as the default point color.
2. Use `info`, `error`, and `success` only for status expression.
3. Use `bg-background-base` as the default screen background.
4. Use `className`, not `style`, for UI styling.
5. Follow Tailwind scale tokens instead of arbitrary pixel values whenever possible.
6. If an existing shared component already exists, follow and reuse it before creating a new pattern.

## Color Rules

- Default point color: `text-primary`, `bg-primary`, `border-primary`
- Status colors: `text-info`, `text-error`, `text-success`
- Default background: `bg-background-base`
- Use `background.gray` only for disabled or muted surfaces when needed

## Styling Rules

- Prefer `className` for layout, spacing, typography, color, radius, and sizing
- Do not use inline `style` unless there is no practical Tailwind alternative
- Prefer Tailwind token classes over arbitrary values
- Reuse existing shared components such as `BottomBar` and `Button` when the UI matches their purpose
- Extend existing components first before creating a new component with overlapping responsibility

## Tailwind Rules

- Use `text-base` instead of `text-[16px]`
- Use `w-1` instead of `w-[4px]`
- Use `px-4`, `py-6`, `rounded-full`, `gap-4` like standard Tailwind utilities first
- Only use arbitrary values when the design cannot be expressed with the default scale

## Example

```tsx
<View className="flex-1 bg-background-base px-4 py-6">
  <Text className="font-extrabold text-base text-primary">Primary Text</Text>

  <View className="rounded-2xl bg-white p-4">
    <Text className="font-regular text-base text-black">Default Content</Text>
  </View>

  <Text className="font-bold text-base text-info">Info Message</Text>
  <Text className="font-bold text-base text-error">Error Message</Text>
  <Text className="font-bold text-base text-success">Success Message</Text>
</View>
```
