package com.saidelhabhab.wishlistservice.mapper;

import com.saidelhabhab.wishlistservice.dto.WishlistResponseDTO;
import com.saidelhabhab.wishlistservice.entity.Wishlist;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring")
public interface WishlistMapper {

    WishlistResponseDTO toDto(Wishlist wishlist);

    List<WishlistResponseDTO> toDtoList(List<Wishlist> list);
}