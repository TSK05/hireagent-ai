package com.hireagent;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;
@SpringBootApplication
@EnableScheduling
public class HireAgentApplication {
 public static void main(String[] args) { SpringApplication.run(HireAgentApplication.class,args); }
}
