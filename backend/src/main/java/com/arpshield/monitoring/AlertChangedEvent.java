package com.arpshield.monitoring;

import com.arpshield.entity.SecurityAlert;

public record AlertChangedEvent(SecurityAlert alert, boolean update) {}
