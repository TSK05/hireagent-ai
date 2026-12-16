FROM node:22-alpine AS webbuild
WORKDIR /frontend
COPY frontend/package*.json ./
RUN npm install --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM maven:3.9-eclipse-temurin-21 AS javabuild
WORKDIR /build
COPY backend/pom.xml ./pom.xml
RUN mvn -q -B -DskipTests dependency:go-offline
COPY backend/src ./src
COPY --from=webbuild /frontend/dist/ ./src/main/resources/static/
RUN mvn -q -B -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=javabuild /build/target/hireagent-0.1.0.jar /app/app.jar
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=60 -XX:ActiveProcessorCount=2"
EXPOSE 8080
CMD ["java","-jar","/app/app.jar"]
