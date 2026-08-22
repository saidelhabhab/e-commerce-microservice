package com.saidelhabhab.userservice.mapper;

import com.saidelhabhab.userservice.dto.AddressDTO;
import com.saidelhabhab.userservice.entity.CustomerAddress;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring")
public interface AddressMapper {

    AddressDTO toDto(CustomerAddress entity);

    List<AddressDTO> toDtoList(List<CustomerAddress> entities);
}
