package com.samulnori.bbaekkom.domain.user.repository;

import com.samulnori.bbaekkom.domain.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    /**
     * 이메일로 사용자를 조회합니다.
     *
     * @param email 조회할 이메일
     * @return 해당 이메일의 User Optional
     */
    Optional<User> findByEmail(String email);
}
