package com.autosam.api.security;

import org.springframework.stereotype.Component;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Rate limiter en memoria (ventana deslizante) por clave (p.ej. IP).
 * Suficiente para una sola instancia. En multi-instancia usar Redis/Bucket4j.
 */
@Component
public class RateLimiter {

    private final Map<String, Deque<Long>> hits = new ConcurrentHashMap<>();

    /**
     * @return true si la acción está permitida (no excede el límite).
     */
    public boolean tryAcquire(String key, int maxHits, long windowMillis) {
        long now = System.currentTimeMillis();
        long windowStart = now - windowMillis;

        Deque<Long> q = hits.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (q) {
            // descartar los hits fuera de la ventana
            while (!q.isEmpty() && q.peekFirst() < windowStart) {
                q.pollFirst();
            }
            if (q.size() >= maxHits) {
                return false;
            }
            q.addLast(now);
            return true;
        }
    }

    /** Segundos que faltan para que se libere un cupo (aprox.), para el header Retry-After. */
    public long retryAfterSeconds(String key, long windowMillis) {
        Deque<Long> q = hits.get(key);
        if (q == null || q.isEmpty()) return 0;
        synchronized (q) {
            Long oldest = q.peekFirst();
            if (oldest == null) return 0;
            long freeAt = oldest + windowMillis;
            long secs = (freeAt - System.currentTimeMillis()) / 1000;
            return Math.max(secs, 1);
        }
    }
}
