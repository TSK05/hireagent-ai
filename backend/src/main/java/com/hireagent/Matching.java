package com.hireagent;

import java.net.URI;
import java.util.Locale;
import java.util.regex.Pattern;

public final class Matching {
 private Matching() {}
 private static Pattern pattern(String expression){return Pattern.compile(expression,Pattern.CASE_INSENSITIVE);}
 private static final Pattern SENIOR=pattern("\\b(senior|staff|principal|lead|manager|architect|director|head|sr|mid.level|experienced|ii|iii|iv)\\b");
 private static final Pattern ENTRY=pattern("\\b(junior|associate|entry.level|graduate|fresher|intern|internship|trainee|jr|new grad|early careers?|engineer i|developer i|designer i|sde[ -]?1|sde i)\\b");
 private static final Pattern RELEVANT=pattern("\\b(java|spring boot|full[ -]?stack|front[ -]?end|back[ -]?end|software engineer|software development engineer|software developer|sde|web developer|ui[ /-]?ux|ux designer|ui designer|product designer|product design|interaction designer|user experience design|user interface design|design intern)\\b");
 private static final Pattern OUTSIDE=pattern("\\b(sdet|test engineer|in test|qa|quality assurance|sales|recruiter|devops|data engineer|machine learning|research engineer|security engineer|graphic design|motion design)\\b");
 private static final Pattern INDIA=pattern("\\b(india|hyderabad|bengaluru|bangalore|pune|chennai|mumbai|navi mumbai|delhi|new delhi|noida|gurugram|gurgaon|kolkata|ahmedabad|kochi|cochin|trivandrum|thiruvananthapuram|coimbatore|visakhapatnam|vizag|vijayawada|bhubaneswar|indore|jaipur|mysuru|mysore|nagpur|chandigarh)\\b");
 private static final Pattern GLOBAL_REMOTE=pattern("\\bremote\\b.*\\b(global(?:ly)?|worldwide|anywhere in the world)\\b|\\b(global(?:ly)?|worldwide)\\b.*\\bremote\\b");
 private static final Pattern YEARS=pattern("\\b(\\d{1,2})\\s*(?:\\+|[-–—]\\s*\\d{1,2}|to\\s*\\d{1,2})?\\s*(?:years?|yrs?)(?:\\s+of)?\\s+(?:[a-z-]+\\s+){0,4}experience\\b");
 private static final Pattern ENTRY_DESCRIPTION=pattern("\\b(freshers?|new grads?|recent graduates?|entry.level|no (?:prior |previous )?experience required|early careers?)\\b");
 private static final Pattern SKILLS=pattern("\\b(java|spring boot|javascript|typescript|react|angular|html|css|figma|prototyping|wireframes?|usability|user research|postgresql|mysql)\\b");
 public static boolean eligibleLocation(String location){return INDIA.matcher(location).find()||GLOBAL_REMOTE.matcher(location).find();}
 public static boolean relevantTitle(String title){return RELEVANT.matcher(title).find()&&!SENIOR.matcher(title).find()&&!OUTSIDE.matcher(title).find();}
 private static String plain(String description){return description.replaceAll("(?i)&(?:lt|gt|nbsp|amp|quot|#\\d+);"," ").replaceAll("<[^>]*>"," ").replaceAll("\\s+"," ");}
 public static boolean higherExperience(String description){
  var m=YEARS.matcher(plain(description));while(m.find())if(Integer.parseInt(m.group(1))>=2)return true;return false;
 }
 public static boolean entryEvidence(String title,String description){
  if(ENTRY.matcher(title).find()||ENTRY_DESCRIPTION.matcher(plain(description)).find())return true;
  var m=YEARS.matcher(plain(description));while(m.find())if(Integer.parseInt(m.group(1))<=1)return true;return false;
 }
 public static int score(String title,String description,String location){
  if(!relevantTitle(title)||higherExperience(description))return 0;
  int n=45;if(entryEvidence(title,description))n+=30;
  if(SKILLS.matcher(plain(description)).find())n+=10;
  if(eligibleLocation(location))n+=15;
  return Math.min(100,n);
 }
 public static String validatedUrl(String value){
  try { URI u=URI.create(value.strip()); if(!"https".equalsIgnoreCase(u.getScheme())||u.getHost()==null||u.getUserInfo()!=null)throw new IllegalArgumentException(); String normalized=u.normalize().toASCIIString(); if(normalized.length()>2000)throw new IllegalArgumentException(); return normalized; }
  catch(RuntimeException e){throw new IllegalArgumentException("Use a valid HTTPS application link");}
 }
}
