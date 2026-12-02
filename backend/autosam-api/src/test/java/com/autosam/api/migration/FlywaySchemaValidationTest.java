package com.autosam.api.migration;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

/**
 * Verifica que las migraciones Flyway (V1 + V2) producen un esquema
 * compatible con el mapeo JPA en modo de validación estricta.
 *
 * <p>Este test arranca el contexto completo de Spring con:</p>
 * <ul>
 *   <li>Flyway habilitado (ejecuta todos los scripts de {@code db/migration/}).</li>
 *   <li>{@code spring.jpa.hibernate.ddl-auto=validate}: si alguna entidad
 *       mapeada no encuentra su tabla/columna, Hibernate falla y el test rompe.</li>
 *   <li>H2 en memoria en modo PostgreSQL (equivalente funcional del motor de prod).</li>
 * </ul>
 *
 * <p>Si el contexto levanta, el esquema de migraciones es coherente con las
 * entidades del Core System (requisito 1.1: arranque limpio con validate).</p>
 */
@SpringBootTest
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:flyway_validate;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=validate",
        "spring.flyway.enabled=true",
        "spring.flyway.clean-disabled=false",
        "spring.flyway.baseline-on-migrate=false",
        "app.seed.enabled=false"
})
class FlywaySchemaValidationTest {

    @Test
    void contextoArrancaConEsquemaValidadoPorFlyway() {
        // Si el contexto se cargó, Flyway aplicó V1+V2 y Hibernate validó el
        // esquema con éxito. La sola ejecución del test (sin excepción) es la
        // aserción. El test fallará al cargar el contexto si el esquema JPA
        // no coincide con las migraciones.
    }
}
