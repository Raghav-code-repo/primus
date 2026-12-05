package com.primus.catalog;

import java.util.TimeZone;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class AcademicCatalogServiceApplication {

	public static void main(String[] args) {
		System.out.println("Print on startup!");
		TimeZone.setDefault(TimeZone.getTimeZone("Asia/Kolkata"));
		SpringApplication.run(AcademicCatalogServiceApplication.class, args);
	}

}
