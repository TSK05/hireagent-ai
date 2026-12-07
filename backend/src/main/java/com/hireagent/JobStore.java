package com.hireagent;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
@Repository
public class JobStore {
 public enum Status { REVIEW, READY, APPLIED, INTERVIEW, REJECTED, SKIPPED }
 public record Job(long id,String title,String company,String location,String url,String description,String source,Status status,int score,String draft,OffsetDateTime createdAt,OffsetDateTime updatedAt){}
 private final JdbcClient db;
 public JobStore(JdbcClient db){this.db=db;}
 public List<Job> list(){return db.sql("SELECT * FROM jobs ORDER BY created_at DESC,id DESC LIMIT 500").query(Job.class).list();}
 public Job get(long id){return db.sql("SELECT * FROM jobs WHERE id=:id").param("id",id).query(Job.class).optional().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Job not found"));}
 public boolean insert(String title,String company,String location,String url,String description,String source){
  return db.sql("INSERT INTO jobs(title,company,location,url,description,source,score) VALUES(:title,:company,:location,:url,:description,:source,:score) ON CONFLICT (url) DO NOTHING")
   .param("title",title).param("company",company).param("location",location).param("url",Matching.validatedUrl(url)).param("description",description).param("source",source).param("score",Matching.score(title,description,location)).update()==1;
 }
 public Job status(long id,Status status){ if(db.sql("UPDATE jobs SET status=:s,updated_at=now() WHERE id=:id").param("s",status.name()).param("id",id).update()==0)throw new ResponseStatusException(HttpStatus.NOT_FOUND);return get(id); }
 public void removeTest(long id){
  int n=db.sql("DELETE FROM jobs WHERE id=:id AND source='Manual' AND url='https://example.com/jobs/test' AND status IN ('REVIEW','SKIPPED')").param("id",id).update();
  if(n==0)throw new ResponseStatusException(HttpStatus.CONFLICT,"Only the unsubmitted example test listing can be removed.");
 }
 public Job draft(long id,String draft){if(db.sql("UPDATE jobs SET draft=:d,updated_at=now() WHERE id=:id").param("d",draft).param("id",id).update()==0)throw new ResponseStatusException(HttpStatus.NOT_FOUND);return get(id);}
}
