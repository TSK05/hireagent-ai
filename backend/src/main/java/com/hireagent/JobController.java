package com.hireagent;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
@RestController
@RequestMapping("/api")
public class JobController {
 private final JobStore store;private final Discovery discovery;
 public JobController(JobStore store,Discovery discovery){this.store=store;this.discovery=discovery;}
 public record NewJob(@NotBlank @Size(max=200) String title,@NotBlank @Size(max=150) String company,@NotBlank @Size(max=200) String location,@NotBlank @Size(max=2000) String url,@Size(max=30000) String description){}
 public record ChangeStatus(@NotNull JobStore.Status status){}
 public record Draft(@NotNull @Size(max=10000) String draft){}
 @GetMapping("/jobs") public List<JobStore.Job> list(){return store.list();}
 @GetMapping("/health") public Map<String,String> health(){return Map.of("status","UP","mode","review-only");}
 @PostMapping(value="/jobs",consumes="application/json") @ResponseStatus(HttpStatus.CREATED)
 public Map<String,Boolean> create(@Valid @RequestBody NewJob j){if(!store.insert(j.title().strip(),j.company().strip(),j.location().strip(),j.url(),j.description()==null?"":j.description(),"Manual"))throw new ResponseStatusException(HttpStatus.CONFLICT,"Application link already exists");return Map.of("created",true);}
 @PatchMapping(value="/jobs/{id}/status",consumes="application/json") public JobStore.Job status(@PathVariable long id,@Valid @RequestBody ChangeStatus r){return store.status(id,r.status());}
 @PutMapping(value="/jobs/{id}/draft",consumes="application/json") public JobStore.Job draft(@PathVariable long id,@Valid @RequestBody Draft r){return store.draft(id,r.draft());}
 @DeleteMapping("/jobs/{id}/test") public Map<String,Boolean> removeTest(@PathVariable long id){store.removeTest(id);return Map.of("removed",true);}
 @PostMapping(value="/discover",consumes="application/json") public Discovery.Report discover(){return discovery.run();}
}
