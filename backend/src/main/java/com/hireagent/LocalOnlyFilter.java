package com.hireagent;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.Set;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
@Component
public class LocalOnlyFilter extends OncePerRequestFilter {
 private static final Set<String> ORIGINS=Set.of("http://localhost:5173","http://127.0.0.1:5173","http://localhost:8080","http://127.0.0.1:8080");
 @Override protected void doFilterInternal(HttpServletRequest r,HttpServletResponse s,FilterChain chain)throws ServletException,IOException{
  if("true".equalsIgnoreCase(System.getenv("HIREAGENT_CLOUD"))){chain.doFilter(r,s);return;}
  String host=r.getHeader("Host"),origin=r.getHeader("Origin");
  if(host==null||!host.matches("(?i)(localhost|127\\.0\\.0\\.1)(:8080|:5173)?")||(origin!=null&&!ORIGINS.contains(origin))){s.sendError(403);return;}
  if(!Set.of("GET","HEAD","OPTIONS").contains(r.getMethod())&&!"1".equals(r.getHeader("X-HireAgent-Local"))){s.sendError(403);return;}
  s.setHeader("X-Content-Type-Options","nosniff");s.setHeader("Cache-Control","no-store");chain.doFilter(r,s);
 }
}
