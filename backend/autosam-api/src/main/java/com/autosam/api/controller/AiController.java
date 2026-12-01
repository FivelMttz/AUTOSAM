package com.autosam.api.controller;

import com.autosam.api.common.ApiException;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/ai")
public class AiController {

    @PostMapping("/generate-image")
    public Map<String, String> generate(@RequestBody Map<String, String> body) {
        // TODO: integrar OpenAI Images / Stability AI
        throw ApiException.badRequest("Generación de imágenes con IA no configurada aún");
    }
}
