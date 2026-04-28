import { api } from '../api';

export async function withdrawAccount(): Promise<void> {
  try {
    await api.delete('/users/me');
  } catch {
    throw new Error('회원 탈퇴에 실패했습니다.');
  }
}
