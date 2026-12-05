package com.primus.content.service;

import java.util.List;
import java.util.UUID;

import com.primus.content.dto.ContentViewResponse;
import com.primus.content.dto.CreateContentRequest;



public interface ContentManagementService {

	ContentViewResponse create(CreateContentRequest r);
	List<ContentViewResponse> list();
	ContentViewResponse get(UUID id);

}
