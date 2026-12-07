package com.hireagent;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class MatchingTest {
 @Test void entryLevelMatch(){assertEquals(100,Matching.score("Junior Java Developer","Spring Boot","Hyderabad, India"));}
 @Test void excludesSenior(){assertEquals(0,Matching.score("Senior Product Designer","Figma","India"));}
 @Test void unrelated(){assertEquals(0,Matching.score("Accountant","Java","India"));}
 @Test void rejectsUnsafeLinks(){for(String u:new String[]{"javascript:alert(1)","http://example.com","https://a@evil.com","https:///x"})assertThrows(IllegalArgumentException.class,()->Matching.validatedUrl(u));}
 @Test void acceptsHttps(){assertEquals("https://example.com/jobs/1",Matching.validatedUrl(" https://example.com/jobs/1 "));}
}
