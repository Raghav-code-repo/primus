package com.primus.catalog;

public class Test {

	public static void main(String[] args) {
		
		Long seq = 100l;
		String code = String.format("GRD-%s-%02d", "PRI", seq);
		System.out.println(code);

	}

}
