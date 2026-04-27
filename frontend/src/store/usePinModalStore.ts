import { create } from 'zustand';

export type PinModalField = 'current' | 'new' | 'confirm';

type PinModalTouchedFields = Record<PinModalField, boolean>;

type PinModalValidationValues = {
  currentPin: string;
  newPin: string;
  confirmPin: string;
};

type PinModalState = {
  isOpen: boolean;
  shouldRender: boolean;
  currentPin: string;
  newPin: string;
  confirmPin: string;
  focusedField: PinModalField | null;
  touchedFields: PinModalTouchedFields;
  errorMessage: string | null;
  open: () => void;
  close: () => void;
  reset: () => void;
  setShouldRender: (value: boolean) => void;
  setCurrentPin: (value: string) => void;
  setNewPin: (value: string) => void;
  setConfirmPin: (value: string) => void;
  setFocusedField: (value: PinModalField | null) => void;
  focusField: (field: PinModalField) => void;
  blurField: (field: PinModalField) => void;
  setFieldTouched: (field: PinModalField) => void;
  setAllFieldsTouched: () => void;
  setErrorMessage: (value: string | null) => void;
};

export function getPinModalValidation({
  currentPin,
  newPin,
  confirmPin,
}: PinModalValidationValues) {
  const getPinError = (label: string, value: string) => {
    if (!value) {
      return `${label}을 입력해 주세요.`;
    }

    if (!/^\d+$/.test(value)) {
      return `${label}은 숫자로만 입력해 주세요.`;
    }

    if (value.length !== 4) {
      return `${label}은 4자리로 입력해 주세요.`;
    }

    return null;
  };

  const errors = {
    current: getPinError('현재 PIN', currentPin),
    new: getPinError('새 PIN', newPin),
    confirm:
      getPinError('새 PIN 확인', confirmPin) ??
      (confirmPin && newPin !== confirmPin
        ? '새 PIN 확인은 새 PIN과 같아야 해요.'
        : null),
  };

  return {
    errors,
    isValid: !errors.current && !errors.new && !errors.confirm,
  };
}

const initialTouchedFields: PinModalTouchedFields = {
  current: false,
  new: false,
  confirm: false,
};

const initialPinModalValues = {
  currentPin: '',
  newPin: '',
  confirmPin: '',
  focusedField: null,
  touchedFields: initialTouchedFields,
  errorMessage: null,
};

export const usePinModalStore = create<PinModalState>((set) => ({
  isOpen: false,
  shouldRender: false,
  ...initialPinModalValues,
  open: () =>
    set({
      isOpen: true,
      shouldRender: true,
      ...initialPinModalValues,
    }),
  close: () =>
    set({
      isOpen: false,
      focusedField: null,
    }),
  reset: () => set(initialPinModalValues),
  setShouldRender: (value) => set({ shouldRender: value }),
  setCurrentPin: (value) =>
    set({
      currentPin: value,
      errorMessage: null,
    }),
  setNewPin: (value) =>
    set({
      newPin: value,
      errorMessage: null,
    }),
  setConfirmPin: (value) =>
    set({
      confirmPin: value,
      errorMessage: null,
    }),
  setFocusedField: (value) => set({ focusedField: value }),
  focusField: (field) => set({ focusedField: field }),
  blurField: (field) =>
    set((state) => ({
      focusedField: state.focusedField === field ? null : state.focusedField,
    })),
  setFieldTouched: (field) =>
    set((state) => ({
      touchedFields: {
        ...state.touchedFields,
        [field]: true,
      },
      errorMessage: null,
    })),
  setAllFieldsTouched: () =>
    set({
      touchedFields: {
        current: true,
        new: true,
        confirm: true,
      },
    }),
  setErrorMessage: (value) => set({ errorMessage: value }),
}));
