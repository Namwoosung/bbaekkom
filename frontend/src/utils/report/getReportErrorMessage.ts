import axios from 'axios';

type ApiErrorBody = {
  message?: string;
};

export function getReportErrorMessage(error: unknown) {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    const status = error.response?.status;
    const message = error.response?.data?.message;

    if (message) {
      return message;
    }

    if (status === 400) {
      return '요청 값이 올바르지 않아요.';
    }

    if (status === 401) {
      return '로그인이 필요해요. 다시 로그인한 뒤 확인해 주세요.';
    }

    if (status === 403) {
      return '이 리포트를 볼 수 있는 권한이 없어요.';
    }

    if (status === 404) {
      return '요청한 리포트를 찾을 수 없어요.';
    }

    if (status && status >= 500) {
      return '서버에서 리포트를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';
    }
  }

  return '리포트를 불러오는 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.';
}
