package com.hireagent;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Fail-closed, single-owner cloud API access. The access key is supplied by the
 * hosting platform, never checked into Git. Browser keeps it in tab memory only.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class CloudAccessFilter extends OncePerRequestFilter {
 @Override protected void doFilterInternal(HttpServletRequest request,HttpServletResponse response,FilterChain chain) throws ServletException,IOException {
  if(!"true".equalsIgnoreCase(System.getenv("HIREAGENT_CLOUD"))){
   chain.doFilter(request,response);return;
  }
  response.setHeader("X-Content-Type-Options","nosniff");
  response.setHeader("Cache-Control","no-store");
  response.setHeader("Referrer-Policy","no-referrer");
  String path=request.getRequestURI();
  if(!path.startsWith("/api/")||path.equals("/api/health")){
   chain.doFilter(request,response);return;
  }
  String token=System.getenv("HIREAGENT_CLOUD_TOKEN");
  if(token==null||token.length()<32){
   response.sendError(503,"Cloud owner access not configured");return;
  }
  String actual=request.getHeader("Authorization");
  byte[] expected=("Bearer "+token).getBytes(StandardCharsets.UTF_8);
  byte[] received=(actual==null?"":actual).getBytes(StandardCharsets.UTF_8);
  if(!MessageDigest.isEqual(expected,received)){
   response.setStatus(401);response.setContentType("application/json");
   response.getWriter().write("{\"message\":\"Authentication required\"}");return;
  }
  String origin=request.getHeader("Origin");
  if(origin!=null){
   try {
    URI uri=URI.create(origin);
    String host=request.getHeader("Host");
    String hostName=host==null?"":host.replaceFirst(":\\d+$","");
    if(!"https".equalsIgnoreCase(uri.getScheme())||!hostName.equalsIgnoreCase(uri.getHost())){
     response.sendError(403);return;
    }
   } catch(IllegalArgumentException ex){response.sendError(403);return;}
  }
  String fetchSite=request.getHeader("Sec-Fetch-Site");
  if("cross-site".equalsIgnoreCase(fetchSite)){response.sendError(403);return;}
  if(!"GET".equals(request.getMethod())&&!"HEAD".equals(request.getMethod())&&!"OPTIONS".equals(request.getMethod())
     &&!"1".equals(request.getHeader("X-HireAgent-Local"))){response.sendError(403);return;}
  chain.doFilter(request,response);
 }
}
