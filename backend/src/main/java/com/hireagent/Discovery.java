package com.hireagent;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
@Service
public class Discovery {
 public record Report(int imported,List<String> warnings){}
 private record Candidate(String title,String board,String location,String url,String description,int score){}
 private final JobStore store;private final JdbcClient db;private final List<String> boards;private final RestClient client;
 public Discovery(JobStore store,JdbcClient db,@Value("${hireagent.boards}") String config){this.store=store;this.db=db;this.boards=Arrays.stream(config.split(",")).map(String::strip).filter(s->s.matches("[A-Za-z0-9_-]{1,80}")).distinct().limit(10).toList();var factory=new JdkClientHttpRequestFactory(java.net.http.HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).build());factory.setReadTimeout(Duration.ofSeconds(12));this.client=RestClient.builder().requestFactory(factory).baseUrl("https://boards-api.greenhouse.io").build();}
 @Scheduled(cron="${hireagent.cron}",zone="${hireagent.timezone}") public void scheduled(){run();}
 public synchronized Report run(){
  List<String> warnings=new ArrayList<>();List<Candidate> candidates=new ArrayList<>();
  if(boards.isEmpty())return new Report(0,List.of("No public Greenhouse board tokens configured. Add GREENHOUSE_BOARDS or import job links manually."));
  long count=db.sql("SELECT count(*) FROM jobs WHERE source='Greenhouse' AND (created_at AT TIME ZONE 'Asia/Kolkata')::date=:day").param("day",LocalDate.now(ZoneId.of("Asia/Kolkata"))).query(Long.class).single();
  if(count>=10)return new Report(0,List.of("Daily discovery cap reached."));
  for(String board:boards){try{
   Map<String,Object> response=client.get().uri("/v1/boards/{board}/jobs?content=true",board).retrieve().body(new ParameterizedTypeReference<Map<String,Object>>(){});
   if(response==null||!(response.get("jobs") instanceof List<?> jobs)){warnings.add(board+": unexpected response");continue;}
   for(Object item:jobs){if(!(item instanceof Map<?,?> j))continue;String title=read(j,"title",200),url=read(j,"absolute_url",2000),description=read(j,"content",30000);String location=j.get("location") instanceof Map<?,?> l?read(l,"name",200):"Unknown";
    int score=Matching.score(title,description,location);String loc=location.toLowerCase(Locale.ROOT);
    if(score<75||!(loc.contains("india")||loc.contains("hyderabad")))continue;
    try{candidates.add(new Candidate(title,board,location,Matching.validatedUrl(url),description,score));}catch(IllegalArgumentException ignored){}
   }
  }catch(Exception e){warnings.add(board+": public feed unavailable; no jobs assumed.");}}
  candidates.sort(Comparator.comparingInt(Candidate::score).reversed());int added=0;
  for(Candidate c:candidates){if(added>=10-count)break;if(store.insert(c.title(),c.board(),c.location(),c.url(),c.description(),"Greenhouse"))added++;}
  return new Report(added,List.copyOf(warnings));
 }
 private static String read(Map<?,?> m,String key,int max){Object v=m.get(key);String s=v==null?"":String.valueOf(v);return s.substring(0,Math.min(max,s.length()));}
}
