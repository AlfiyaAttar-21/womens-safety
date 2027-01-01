
# Stage 1: Build React frontend
FROM node:22 AS frontend-build

WORKDIR /frontend

COPY frontend/package*.json ./
RUN npm install

COPY frontend/ ./
RUN npm run build


# Stage 2: Build Spring Boot backend
FROM eclipse-temurin:21-jdk AS backend-build

WORKDIR /app

COPY backend/ ./

RUN chmod +x mvnw
RUN ./mvnw clean package -DskipTests

# Copy React build into Spring Boot static folder
COPY --from=frontend-build /frontend/dist/ ./src/main/resources/static/


# Stage 3: Run application
FROM eclipse-temurin:21-jre

WORKDIR /app

COPY --from=backend-build /app/target/*.jar app.jar

EXPOSE 10000

ENTRYPOINT ["sh", "-c", "java -jar app.jar --server.port=${PORT:-10000}"]
