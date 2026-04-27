package com.samulnori.bbaekkom.domain.character.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "hidden_prompts")
public class HiddenPrompt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "hidden_prompt_id", columnDefinition = "bigint unsigned")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "character_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Character character;

    @Column(nullable = false, length = 300)
    private String prompt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Builder
    private HiddenPrompt(Character character, String prompt) {
        this.character = character;
        this.prompt = prompt;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    /**
     * 히든 프롬프트를 생성합니다.
     * 
     * @param character 소속 캐릭터
     * @param prompt 프롬프트 내용
     * @return 생성된 히든 프롬프트 엔티티
     */
    public static HiddenPrompt create(Character character, String prompt) {
        return HiddenPrompt.builder()
                .character(character)
                .prompt(prompt)
                .build();
    }

    /**
     * 히든 프롬프트 내용을 수정합니다.
     * 
     * @param prompt 수정할 프롬프트 내용
     */
    public void update(String prompt) {
        this.prompt = prompt;
        this.updatedAt = LocalDateTime.now();
    }
}
