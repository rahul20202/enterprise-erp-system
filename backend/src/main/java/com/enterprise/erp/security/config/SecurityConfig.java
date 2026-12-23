package com.enterprise.erp.security.config;

import com.enterprise.erp.common.dto.ApiError;
import com.enterprise.erp.security.jwt.JwtAuthenticationFilter;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.annotation.web.configurers.HeadersConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final ObjectMapper objectMapper;
    private final List<String> allowedOrigins;

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthenticationFilter,
            ObjectMapper objectMapper,
            @Value("${app.cors.allowed-origins}") String allowedOriginsCsv
    ) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.objectMapper = objectMapper;
        this.allowedOrigins = Arrays.stream(allowedOriginsCsv.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .headers(headers -> headers.frameOptions(HeadersConfigurer.FrameOptionsConfig::sameOrigin))
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((req, res, authEx) -> {
                            res.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                            res.setContentType(MediaType.APPLICATION_JSON_VALUE);
                            objectMapper.writeValue(res.getWriter(),
                                    ApiError.of(401, "Unauthorized", "Authentication required.", req.getRequestURI()));
                        })
                        .accessDeniedHandler((req, res, deniedEx) -> {
                            res.setStatus(HttpServletResponse.SC_FORBIDDEN);
                            res.setContentType(MediaType.APPLICATION_JSON_VALUE);
                            objectMapper.writeValue(res.getWriter(),
                                    ApiError.of(403, "Forbidden", "You do not have permission to access this resource.", req.getRequestURI()));
                        })
                )
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(
                                "/api/auth/login",
                                "/swagger-ui/**",
                                "/swagger-ui.html",
                                "/v3/api-docs/**",
                                "/h2-console/**",
                                "/actuator/health"
                        ).permitAll()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/purchases/orders/*/receive")
                            .hasAnyRole("ADMIN", "PURCHASE_MANAGER", "INVENTORY_MANAGER")
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/purchases/**")
                            .hasAnyRole("ADMIN", "PURCHASE_MANAGER")
                        .requestMatchers(org.springframework.http.HttpMethod.PUT, "/api/purchases/**")
                            .hasAnyRole("ADMIN", "PURCHASE_MANAGER")
                        .requestMatchers("/api/purchases/**")
                            .hasAnyRole("ADMIN", "PURCHASE_MANAGER", "INVENTORY_MANAGER")
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/sales/orders/*/ship", "/api/sales/orders/*/deliver")
                            .hasAnyRole("ADMIN", "SALES_MANAGER", "INVENTORY_MANAGER")
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/sales/**")
                            .hasAnyRole("ADMIN", "SALES_MANAGER")
                        .requestMatchers(org.springframework.http.HttpMethod.PUT, "/api/sales/**")
                            .hasAnyRole("ADMIN", "SALES_MANAGER")
                        .requestMatchers("/api/sales/**")
                            .hasAnyRole("ADMIN", "SALES_MANAGER", "INVENTORY_MANAGER")
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/employees/departments")
                            .authenticated()
                        .requestMatchers("/api/employees/**")
                            .hasAnyRole("ADMIN", "HR_MANAGER")
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/inventory/**")
                            .hasAnyRole("ADMIN", "INVENTORY_MANAGER")
                        .requestMatchers(org.springframework.http.HttpMethod.PUT, "/api/inventory/**")
                            .hasAnyRole("ADMIN", "INVENTORY_MANAGER")
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(allowedOrigins);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept"));
        config.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }
}
