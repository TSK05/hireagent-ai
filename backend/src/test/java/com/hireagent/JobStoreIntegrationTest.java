package com.hireagent;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.NONE,properties="spring.task.scheduling.enabled=false")
@EnabledIfEnvironmentVariable(named="RUN_DB_TESTS",matches="true")
@Transactional
class JobStoreIntegrationTest {
 @Autowired JobStore store;
 @Test void savesDeduplicatesAndUpdatesJob(){
  String url="https://example.com/jobs/"+UUID.randomUUID();
  assertTrue(store.insert("Junior Java Developer","Example","India",url,"Spring Boot","Manual"));
  assertFalse(store.insert("Duplicate","Example","India",url,"","Manual"));
  var j=store.list().stream().filter(x->x.url().equals(url)).findFirst().orElseThrow();
  assertEquals(JobStore.Status.REVIEW,j.status());
  assertEquals(100,j.score());
  assertEquals(JobStore.Status.READY,store.status(j.id(),JobStore.Status.READY).status());
  assertEquals("My draft",store.draft(j.id(),"My draft").draft());
 }
}
