package com.samulnori.bbaekkom.common.dto;

import java.util.List;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import org.springframework.data.domain.Page;

@Getter
@Builder
@AllArgsConstructor(access = AccessLevel.PROTECTED)
/**
 * 페이징 처리된 공통 데이터 응답 클래스
 * 
 * @param content       : 페이징된 데이터 목록
 * @param pageNumber    : 현재 페이지 번호 (0부터 시작)
 * @param pageSize      : 페이지 당 요청된 데이터 개수
 * @param totalElements : 조건에 맞는 전체 데이터 개수
 * @param totalPages    : 전체 페이지 수
 * @param hasNext       : 다음 페이지 존재 여부
 */
public class PageResponse<T> {

    private final List<T> content;
    private final int pageNumber;
    private final int pageSize;
    private final long totalElements;
    private final int totalPages;
    private final boolean hasNext;

    /**
     * Page 객체를 이용해 생성하는 팩토리 메서드
     */
    public static <T> PageResponse<T> of(Page<T> page) {
        return PageResponse.<T>builder()
                .content(page.getContent())
                .pageNumber(page.getNumber())
                .pageSize(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .hasNext(page.hasNext())
                .build();
    }

    /**
     * 쿼리 결과를 수동으로 매핑할 때 사용하는 팩토리 메서드
     */
    public static <T> PageResponse<T> of(List<T> content, int pageNumber, int pageSize, long totalElements,
            int totalPages, boolean hasNext) {
        return PageResponse.<T>builder()
                .content(content)
                .pageNumber(pageNumber)
                .pageSize(pageSize)
                .totalElements(totalElements)
                .totalPages(totalPages)
                .hasNext(hasNext)
                .build();
    }
}
