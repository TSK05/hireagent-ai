package com.hireagent;
import java.net.URI;
import java.util.Locale;
import java.util.regex.Pattern;
public final class Matching {
 private Matching() {}
 private static final Pattern SENIOR=Pattern.compile("\\b(senior|staff|principal|lead|manager|architect|director|head|sr)\\b",Pattern.CASE_INSENSITIVE);
 private static final Pattern ENTRY=Pattern.compile("\\b(junior|associate|entry.level|graduate|fresher|intern|trainee|jr)\\b",Pattern.CASE_INSENSITIVE);
 private static final Pattern RELEVANT=Pattern.compile("\\b(java|spring boot|full[ -]?stack|front[ -]?end|software engineer|software developer|ui[ /-]?ux|ux designer|ui designer|product designer|product design|interaction designer)\\b",Pattern.CASE_INSENSITIVE);
 public static int score(String title,String description,String location){
  if(SENIOR.matcher(title).find()||!RELEVANT.matcher(title).find())return 0;
  int n=45; if(ENTRY.matcher(title).find()) n+=30;
  String d=description.toLowerCase(Locale.ROOT); if(d.contains("java")||d.contains("figma")||d.contains("spring boot")||d.contains("react")||d.contains("prototyp"))n+=10;
  String l=location.toLowerCase(Locale.ROOT);if(l.contains("india")||l.contains("hyderabad"))n+=15;
  return Math.min(100,n);
 }
 public static String validatedUrl(String value){
  try { URI u=URI.create(value.strip()); if(!"https".equalsIgnoreCase(u.getScheme())||u.getHost()==null||u.getUserInfo()!=null)throw new IllegalArgumentException(); String normalized=u.normalize().toASCIIString(); if(normalized.length()>2000)throw new IllegalArgumentException(); return normalized; }
  catch(RuntimeException e){throw new IllegalArgumentException("Use a valid HTTPS application link");}
 }
}
