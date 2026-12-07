package com.hireagent;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class MatchingTest {
 @Test void entryLevelMatch(){assertEquals(100,Matching.score("Junior Java Developer","Spring Boot","Hyderabad, India"));}
 @Test void excludesSenior(){assertEquals(0,Matching.score("Senior Product Designer","Figma","India"));}
 @Test void unrelated(){assertEquals(0,Matching.score("Accountant","Java","India"));}
 @Test void recognizesCitiesAndLevels(){
  assertEquals(100,Matching.score("Software Engineer I","Java","Bengaluru"));
  assertEquals(100,Matching.score("Product Designer","Figma, 0-1 years of experience","Pune"));
  assertEquals(100,Matching.score("SDE I","Java","Remote Globally"));
  assertFalse(Matching.eligibleLocation("Remote US"));
  assertFalse(Matching.eligibleLocation("Indiana"));
 }
 @Test void recognizesEarlyCareers(){assertEquals(100,Matching.score("Software Engineer, Full-Stack (Early Careers)","Java","Bengaluru"));}
 @Test void excludesHigherExperience(){
  assertEquals(0,Matching.score("Java Developer","3+ years of professional experience","Chennai"));
  assertEquals(0,Matching.score("Software Engineer II","React","India"));
  assertEquals(0,Matching.score("Software Development Engineer in Test I","Java","India"));
 }
 @Test void unverifiedExperienceRequiresReview(){
  assertEquals(70,Matching.score("Backend Engineer","Spring Boot","Mumbai"));
  assertFalse(Matching.entryEvidence("Backend Engineer","Spring Boot"));
 }
 @Test void rejectsUnsafeLinks(){for(String u:new String[]{"javascript:alert(1)","http://example.com","https://a@evil.com","https:///x"})assertThrows(IllegalArgumentException.class,()->Matching.validatedUrl(u));}
 @Test void acceptsHttps(){assertEquals("https://example.com/jobs/1",Matching.validatedUrl(" https://example.com/jobs/1 "));}
}
