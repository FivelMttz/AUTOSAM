# ============================================================
# Dockerfile multi-stage para autosam-api (Fase 1 · Módulo 4.2)
# Etapa 1: compila y empaqueta con Maven (imagen JDK + mvnw).
# Etapa 2: imagen JRE mínima solo con el jar.
# Sin secretos hardcodeados: todo se inyecta por variables de entorno.
# ============================================================

# ---------- Etapa de build ----------
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app

# Cache de dependencias
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline

# Código y empaquetado (omite tests en build de imagen; los tests corren en CI)
COPY src/ src/
RUN ./mvnw -B -q clean package -DskipTests

# ---------- Etapa de runtime ----------
FROM eclipse-temurin:21-jre AS runtime
WORKDIR /app

# wget para el HEALTHCHECK (la imagen JRE de Temurin no lo trae por defecto).
RUN apt-get update \
    && apt-get install -y --no-install-recommends wget \
    && rm -rf /var/lib/apt/lists/*

# Usuario sin privilegios
RUN groupadd --system app && useradd --system --gid app app

# Carpeta persistente para fotos subidas (se monta como volumen)
RUN mkdir -p /data/uploads && chown -R app:app /data

COPY --from=build /app/target/autosam-api*.jar /app/app.jar
RUN chown -R app:app /app
USER app

ENV SPRING_PROFILES_ACTIVE=prod \
    STORAGE_PATH=/data/uploads \
    SERVER_PORT=8080
EXPOSE 8080

# Healthcheck contra actuator
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -qO- http://localhost:8080/actuator/health || exit 1

ENTRYPOINT ["java", "-jar", "/app/app.jar"]

