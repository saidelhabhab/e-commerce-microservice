package com.saidelhabhab.userservice.mapper;

import com.saidelhabhab.userservice.dto.UserProfileDTO;
import com.saidelhabhab.userservice.entity.UserProfile;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface UserMapper {

    UserProfileDTO toDto(UserProfile entity);

    UserProfile toEntity(UserProfileDTO dto);
}
