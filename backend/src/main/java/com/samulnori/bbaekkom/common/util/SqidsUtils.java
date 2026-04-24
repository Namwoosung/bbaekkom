package com.samulnori.bbaekkom.common.util;

import lombok.RequiredArgsConstructor;
import org.sqids.Sqids;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
public class SqidsUtils {

    private final Sqids sqids;

    /**
     * PK(Long)를 Sqids 해시 문자열로 인코딩합니다.
     *
     * @param id 인코딩할 PK
     * @return 인코딩된 해시 문자열
     */
    public String encode(Long id) {
        if (id == null) {
            return null;
        }
        return sqids.encode(List.of(id));
    }

    /**
     * Sqids 해시 문자열을 원래의 PK(Long)로 디코딩합니다.
     *
     * @param hash 디코딩할 해시 문자열
     * @return 디코딩된 PK (유효하지 않은 경우 null)
     */
    public Long decode(String hash) {
        if (hash == null || hash.isBlank()) {
            return null;
        }
        List<Long> numbers = sqids.decode(hash);
        return numbers.isEmpty() ? null : numbers.getFirst();
    }
}
