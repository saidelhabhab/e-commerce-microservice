package com.saidelhabhab.cartservice.mapper;

import com.saidelhabhab.cartservice.dto.*;
import com.saidelhabhab.cartservice.entity.*;

import java.util.List;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface CartMapper {

    @Mapping(source = "items", target = "items")
    CartDTO toDto(Cart cart);

    CartItemDTO toDto(CartItem item);

    List<CartItemDTO> toItemDtoList(List<CartItem> items);
}