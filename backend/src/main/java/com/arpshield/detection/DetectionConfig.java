package com.arpshield.detection;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DetectionConfig {
    private String gatewayIp;
    @Builder.Default private int ipMacChangeWeight = 25;
    @Builder.Default private int gatewayMacChangeWeight = 40;
    @Builder.Default private int unknownDeviceWeight = 15;
    @Builder.Default private int arpFrequencyWeight = 20;
    @Builder.Default private int repeatedMappingWeight = 20;
    @Builder.Default private int duplicateIpWeight = 20;
    @Builder.Default private int multipleIndicatorsWeight = 30;

    @Builder.Default private int mediumMin = 25;
    @Builder.Default private int highMin = 50;
    @Builder.Default private int criticalMin = 75;

    @Builder.Default private int arpFrequencyThresholdPerMin = 30;
    @Builder.Default private int rapidChangeWindowSeconds = 300;
    @Builder.Default private int rapidChangeMinChanges = 3;
    @Builder.Default private int duplicateWindowSeconds = 120;
    @Builder.Default private int correlationWindowMinutes = 10;
    @Builder.Default private int dedupWindowMinutes = 15;
    @Builder.Default private int updateIntervalSeconds = 30;

    @Builder.Default private boolean analysisEnabled = true;
    @Builder.Default private boolean unknownDeviceEnabled = true;
    @Builder.Default private boolean gatewayMonitoringEnabled = true;

    public static DetectionConfig defaults(String gatewayIp) {
        return DetectionConfig.builder()
                .gatewayIp(gatewayIp)
                .build();
    }
}
