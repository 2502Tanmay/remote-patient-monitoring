package com.rpm.system.security;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Authenticates the STOMP CONNECT frame.
 *
 * <p>The HTTP upgrade to /ws stays public so browsers can open the socket, but
 * nothing is readable until the client proves who it is. The browser sends the
 * same JWT as the REST API in the CONNECT frame's {@code Authorization} native
 * header.</p>
 */
@Component
public class StompAuthChannelInterceptor implements ChannelInterceptor {

    private final JwtUtil jwtUtil;

    public StompAuthChannelInterceptor(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null || accessor.getCommand() == null) return message;

        StompCommand command = accessor.getCommand();

        if (StompCommand.CONNECT.equals(command) || StompCommand.STOMP.equals(command)) {
            String header = accessor.getFirstNativeHeader("Authorization");
            if (header == null) header = accessor.getFirstNativeHeader("authorization");
            if (header == null || !header.startsWith("Bearer ")) {
                throw new MessagingException("STOMP CONNECT rejected: missing bearer token");
            }
            try {
                String token = header.substring("Bearer ".length()).trim();
                String username = jwtUtil.extractUsername(token);
                String role = jwtUtil.extractRole(token);
                if (username == null || role == null) {
                    throw new MessagingException("STOMP CONNECT rejected: invalid token");
                }
                accessor.setUser(new UsernamePasswordAuthenticationToken(
                        username, null, List.of(new SimpleGrantedAuthority("ROLE_" + role))));
            } catch (MessagingException e) {
                throw e;
            } catch (Exception e) {
                throw new MessagingException("STOMP CONNECT rejected: invalid or expired token", e);
            }
            return message;
        }

        if (accessor.getUser() == null) {
            throw new MessagingException("STOMP " + command + " rejected: not authenticated");
        }

        return message;
    }
}
