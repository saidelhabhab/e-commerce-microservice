package com.saidelhabhab.productservice.mapper;

import com.saidelhabhab.productservice.dto.ReviewDTO;
import com.saidelhabhab.productservice.entity.Review;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring")
public interface ReviewMapper {

    ReviewDTO toDto(Review entity);

    List<ReviewDTO> toDtoList(List<Review> list);
}
