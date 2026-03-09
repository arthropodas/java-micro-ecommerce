package com.ecommerce.order.service;

import com.ecommerce.order.dto.*;
import com.ecommerce.order.entity.OrderEntity;
import com.ecommerce.order.entity.OrderItemEntity;
import com.ecommerce.order.repository.OrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class OrderService {

    private final OrderRepository orderRepository;

    public OrderService(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    @Transactional
    public OrderResponse createOrder(Long userId, CreateOrderRequest request) {
        OrderEntity order = new OrderEntity();
        order.setUserId(userId);
        order.setStatus("PENDING");
        double total = 0;
        for (OrderItemRequest req : request.getItems()) {
            OrderItemEntity item = new OrderItemEntity();
            item.setOrder(order);
            item.setProductId(req.getProductId());
            item.setProductName(req.getProductName());
            item.setPrice(req.getPrice());
            item.setQuantity(req.getQuantity());
            order.getItems().add(item);
            total += req.getPrice() * req.getQuantity();
        }
        order.setTotalAmount(total);
        order = orderRepository.save(order);
        return toResponse(order);
    }

    public List<OrderResponse> getOrdersByUser(Long userId) {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public OrderResponse getOrder(Long orderId, Long userId) {
        OrderEntity order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));
        if (!order.getUserId().equals(userId)) {
            throw new IllegalArgumentException("Order not found");
        }
        return toResponse(order);
    }

    private OrderResponse toResponse(OrderEntity order) {
        OrderResponse res = new OrderResponse();
        res.setId(order.getId());
        res.setUserId(order.getUserId());
        res.setStatus(order.getStatus());
        res.setTotalAmount(order.getTotalAmount());
        res.setCreatedAt(order.getCreatedAt());
        res.setItems(order.getItems().stream().map(i -> {
            OrderItemResponse oi = new OrderItemResponse();
            oi.setProductId(i.getProductId());
            oi.setProductName(i.getProductName());
            oi.setPrice(i.getPrice());
            oi.setQuantity(i.getQuantity());
            return oi;
        }).collect(Collectors.toList()));
        return res;
    }
}
