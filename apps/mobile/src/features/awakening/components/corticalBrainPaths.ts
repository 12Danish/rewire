export interface CorticalPathSpec {
  id: string;
  hemisphere: 'left' | 'right';
  d: string;
  strokeWidth: number;
  /** Exact precomputed cubic-Bezier arc length in viewBox units */
  length: number;
  /** Delay after NEURAL_IGNITE_START (ms) when this pathway begins illuminating */
  startOffsetMs: number;
  /** Duration of directional pink stroke reveal (ms) */
  durationMs: number;
  /** Whether this primary pathway carries travelling saturated-pink electrical pulses */
  carryPulse: boolean;
  /** Pre-sampled evenly spaced [x, y] points along the curved fold */
  samples?: ReadonlyArray<readonly [number, number]>;
}

export const BRAIN_VIEWBOX = {
  width: 320,
  height: 380,
} as const;

export const BRAIN_CENTER_SPARK = {
  x: 160,
  y: 178,
} as const;

export const LEFT_HEMISPHERE_PATHS: readonly CorticalPathSpec[] = [
  {
    "id": "L-fissure-ant",
    "hemisphere": "left",
    "d": "M 155 178 C 152 142, 157 104, 155 68 C 154 44, 144 30, 124 28",
    "strokeWidth": 3.4,
    "length": 166.2,
    "startOffsetMs": 240,
    "durationMs": 620,
    "carryPulse": true,
    "samples": [
      [
        155.0,
        178.0
      ],
      [
        154.3,
        167.6
      ],
      [
        154.1,
        157.2
      ],
      [
        154.0,
        146.9
      ],
      [
        154.2,
        136.5
      ],
      [
        154.5,
        126.1
      ],
      [
        154.9,
        115.7
      ],
      [
        155.2,
        105.3
      ],
      [
        155.4,
        94.9
      ],
      [
        155.5,
        84.5
      ],
      [
        155.3,
        74.1
      ],
      [
        154.7,
        63.8
      ],
      [
        153.0,
        53.5
      ],
      [
        149.3,
        43.9
      ],
      [
        142.9,
        35.7
      ],
      [
        134.1,
        30.3
      ],
      [
        124.0,
        28.0
      ]
    ]
  },
  {
    "id": "L-outer-front",
    "hemisphere": "left",
    "d": "M 124 28 C 98 26, 72 44, 62 68 C 58 78, 52 80, 50 92 C 42 108, 46 122, 40 138 C 36 148, 32 158, 34 172",
    "strokeWidth": 3.5,
    "length": 187.9,
    "startOffsetMs": 780,
    "durationMs": 760,
    "carryPulse": true,
    "samples": [
      [
        124.0,
        28.0
      ],
      [
        112.3,
        28.4
      ],
      [
        100.9,
        31.3
      ],
      [
        90.3,
        36.2
      ],
      [
        80.7,
        43.0
      ],
      [
        72.4,
        51.2
      ],
      [
        65.6,
        60.8
      ],
      [
        60.4,
        71.4
      ],
      [
        54.0,
        81.2
      ],
      [
        50.0,
        92.1
      ],
      [
        46.0,
        103.1
      ],
      [
        44.3,
        114.7
      ],
      [
        43.0,
        126.4
      ],
      [
        40.1,
        137.8
      ],
      [
        36.0,
        148.8
      ],
      [
        33.7,
        160.3
      ],
      [
        34.0,
        172.0
      ]
    ]
  },
  {
    "id": "L-outer-par",
    "hemisphere": "left",
    "d": "M 34 172 C 26 190, 24 212, 30 234 C 34 248, 36 262, 46 282 C 56 306, 74 334, 102 346",
    "strokeWidth": 3.5,
    "length": 201.2,
    "startOffsetMs": 1220,
    "durationMs": 800,
    "carryPulse": true,
    "samples": [
      [
        34.0,
        172.0
      ],
      [
        29.8,
        183.8
      ],
      [
        27.3,
        196.1
      ],
      [
        26.5,
        208.7
      ],
      [
        27.4,
        221.2
      ],
      [
        29.9,
        233.5
      ],
      [
        33.1,
        245.7
      ],
      [
        36.4,
        257.8
      ],
      [
        40.5,
        269.7
      ],
      [
        45.6,
        281.2
      ],
      [
        50.9,
        292.6
      ],
      [
        56.9,
        303.6
      ],
      [
        63.9,
        314.1
      ],
      [
        71.8,
        323.8
      ],
      [
        80.8,
        332.6
      ],
      [
        90.9,
        340.1
      ],
      [
        102.0,
        346.0
      ]
    ]
  },
  {
    "id": "L-fissure-post",
    "hemisphere": "left",
    "d": "M 155 178 C 157 222, 152 272, 154 316 C 155 338, 132 354, 102 346",
    "strokeWidth": 3.4,
    "length": 208.3,
    "startOffsetMs": 320,
    "durationMs": 760,
    "carryPulse": false
  },
  {
    "id": "L-central",
    "hemisphere": "left",
    "d": "M 150 184 C 134 188, 122 174, 104 180 C 86 186, 72 168, 54 164 C 44 162, 38 168, 34 172",
    "strokeWidth": 2.9,
    "length": 123.5,
    "startOffsetMs": 380,
    "durationMs": 700,
    "carryPulse": true,
    "samples": [
      [
        150.0,
        184.0
      ],
      [
        142.3,
        184.7
      ],
      [
        134.8,
        183.3
      ],
      [
        127.4,
        181.1
      ],
      [
        119.9,
        179.2
      ],
      [
        112.2,
        178.5
      ],
      [
        104.6,
        179.8
      ],
      [
        97.1,
        181.2
      ],
      [
        89.5,
        180.2
      ],
      [
        82.3,
        177.4
      ],
      [
        75.5,
        173.8
      ],
      [
        68.7,
        170.0
      ],
      [
        61.8,
        166.6
      ],
      [
        54.5,
        164.1
      ],
      [
        46.8,
        163.9
      ],
      [
        39.8,
        166.9
      ],
      [
        34.0,
        172.0
      ]
    ]
  },
  {
    "id": "L-precentral",
    "hemisphere": "left",
    "d": "M 138 148 C 122 142, 114 156, 96 150 C 78 144, 70 128, 52 134",
    "strokeWidth": 2.5,
    "length": 91.5,
    "startOffsetMs": 580,
    "durationMs": 620,
    "carryPulse": false
  },
  {
    "id": "L-postcentral",
    "hemisphere": "left",
    "d": "M 146 218 C 128 210, 118 228, 96 222 C 74 216, 66 200, 46 206 C 36 210, 32 222, 30 234",
    "strokeWidth": 2.5,
    "length": 139.2,
    "startOffsetMs": 620,
    "durationMs": 660,
    "carryPulse": true,
    "samples": [
      [
        146.0,
        218.0
      ],
      [
        137.6,
        215.9
      ],
      [
        129.0,
        217.1
      ],
      [
        120.8,
        219.9
      ],
      [
        112.5,
        222.4
      ],
      [
        103.8,
        223.2
      ],
      [
        95.3,
        221.8
      ],
      [
        87.1,
        218.8
      ],
      [
        79.4,
        214.8
      ],
      [
        71.9,
        210.4
      ],
      [
        64.1,
        206.6
      ],
      [
        55.7,
        204.7
      ],
      [
        47.0,
        205.7
      ],
      [
        39.7,
        210.2
      ],
      [
        34.8,
        217.4
      ],
      [
        31.8,
        225.5
      ],
      [
        30.0,
        234.0
      ]
    ]
  },
  {
    "id": "L-front-med-1",
    "hemisphere": "left",
    "d": "M 153 114 C 138 110, 134 128, 120 126 C 106 124, 106 102, 120 96 C 132 90, 138 74, 128 60",
    "strokeWidth": 2.5,
    "length": 118.2,
    "startOffsetMs": 660,
    "durationMs": 720,
    "carryPulse": true,
    "samples": [
      [
        153.0,
        114.0
      ],
      [
        145.7,
        113.8
      ],
      [
        139.1,
        117.0
      ],
      [
        133.3,
        121.5
      ],
      [
        127.0,
        125.3
      ],
      [
        119.7,
        125.9
      ],
      [
        113.2,
        122.6
      ],
      [
        109.9,
        116.1
      ],
      [
        109.9,
        108.8
      ],
      [
        112.7,
        102.0
      ],
      [
        118.0,
        97.0
      ],
      [
        124.3,
        93.2
      ],
      [
        129.2,
        87.7
      ],
      [
        132.2,
        81.0
      ],
      [
        133.0,
        73.7
      ],
      [
        131.5,
        66.5
      ],
      [
        128.0,
        60.0
      ]
    ]
  },
  {
    "id": "L-front-ant",
    "hemisphere": "left",
    "d": "M 124 28 C 122 44, 108 46, 102 60 C 96 74, 112 82, 102 94",
    "strokeWidth": 2.3,
    "length": 75.4,
    "startOffsetMs": 980,
    "durationMs": 560,
    "carryPulse": false
  },
  {
    "id": "L-front-lat",
    "hemisphere": "left",
    "d": "M 50 92 C 66 94, 72 78, 86 84 C 98 90, 88 112, 74 114 C 62 116, 58 106, 52 114",
    "strokeWidth": 2.4,
    "length": 102.3,
    "startOffsetMs": 1060,
    "durationMs": 640,
    "carryPulse": false
  },
  {
    "id": "L-front-pole",
    "hemisphere": "left",
    "d": "M 74 54 C 84 62, 78 74, 88 78",
    "strokeWidth": 2.1,
    "length": 28.8,
    "startOffsetMs": 1240,
    "durationMs": 420,
    "carryPulse": false
  },
  {
    "id": "L-intraparietal",
    "hemisphere": "left",
    "d": "M 114 224 C 118 244, 96 254, 104 274 C 112 292, 132 288, 138 272",
    "strokeWidth": 2.6,
    "length": 98.0,
    "startOffsetMs": 880,
    "durationMs": 700,
    "carryPulse": true,
    "samples": [
      [
        114.0,
        224.0
      ],
      [
        114.5,
        230.1
      ],
      [
        113.4,
        236.1
      ],
      [
        111.2,
        241.8
      ],
      [
        108.4,
        247.3
      ],
      [
        105.6,
        252.7
      ],
      [
        103.3,
        258.4
      ],
      [
        102.3,
        264.4
      ],
      [
        102.9,
        270.5
      ],
      [
        105.1,
        276.1
      ],
      [
        108.7,
        281.0
      ],
      [
        113.7,
        284.5
      ],
      [
        119.7,
        285.8
      ],
      [
        125.7,
        284.8
      ],
      [
        131.0,
        281.8
      ],
      [
        135.2,
        277.4
      ],
      [
        138.0,
        272.0
      ]
    ]
  },
  {
    "id": "L-temp-par",
    "hemisphere": "left",
    "d": "M 46 282 C 64 278, 66 258, 80 260 C 92 262, 86 286, 74 294 C 64 300, 74 316, 90 314",
    "strokeWidth": 2.4,
    "length": 118.1,
    "startOffsetMs": 1180,
    "durationMs": 680,
    "carryPulse": false
  },
  {
    "id": "L-par-med",
    "hemisphere": "left",
    "d": "M 152 254 C 138 250, 132 234, 120 242",
    "strokeWidth": 2.2,
    "length": 36.5,
    "startOffsetMs": 760,
    "durationMs": 440,
    "carryPulse": false
  },
  {
    "id": "L-occipital-1",
    "hemisphere": "left",
    "d": "M 104 282 C 98 302, 114 310, 110 328 C 108 336, 104 340, 102 346",
    "strokeWidth": 2.4,
    "length": 67.2,
    "startOffsetMs": 1360,
    "durationMs": 580,
    "carryPulse": false
  },
  {
    "id": "L-occipital-2",
    "hemisphere": "left",
    "d": "M 152 308 C 136 306, 132 324, 120 326",
    "strokeWidth": 2.2,
    "length": 38.1,
    "startOffsetMs": 1460,
    "durationMs": 460,
    "carryPulse": false
  }
];

export const RIGHT_HEMISPHERE_PATHS: readonly CorticalPathSpec[] = [
  {
    "id": "R-fissure-ant",
    "hemisphere": "right",
    "d": "M 165 178 C 168 140, 163 102, 165 66 C 166 42, 178 28, 200 30",
    "strokeWidth": 3.4,
    "length": 169.7,
    "startOffsetMs": 270,
    "durationMs": 620,
    "carryPulse": false
  },
  {
    "id": "R-outer-front",
    "hemisphere": "right",
    "d": "M 200 30 C 226 32, 248 48, 258 72 C 264 84, 270 86, 272 98 C 280 114, 274 128, 282 144 C 286 154, 288 164, 286 176",
    "strokeWidth": 3.5,
    "length": 185.3,
    "startOffsetMs": 820,
    "durationMs": 760,
    "carryPulse": true,
    "samples": [
      [
        200.0,
        30.0
      ],
      [
        211.4,
        31.8
      ],
      [
        222.4,
        35.5
      ],
      [
        232.6,
        41.1
      ],
      [
        241.6,
        48.2
      ],
      [
        249.3,
        56.9
      ],
      [
        255.5,
        66.7
      ],
      [
        260.8,
        76.9
      ],
      [
        267.5,
        86.4
      ],
      [
        271.8,
        97.0
      ],
      [
        275.5,
        108.0
      ],
      [
        276.9,
        119.5
      ],
      [
        278.0,
        131.0
      ],
      [
        281.1,
        142.1
      ],
      [
        285.0,
        153.0
      ],
      [
        286.7,
        164.5
      ],
      [
        286.0,
        176.0
      ]
    ]
  },
  {
    "id": "R-outer-par",
    "hemisphere": "right",
    "d": "M 286 176 C 294 196, 294 218, 288 238 C 284 252, 280 266, 270 286 C 258 310, 240 334, 212 344",
    "strokeWidth": 3.5,
    "length": 198.7,
    "startOffsetMs": 1260,
    "durationMs": 800,
    "carryPulse": true,
    "samples": [
      [
        286.0,
        176.0
      ],
      [
        289.8,
        187.8
      ],
      [
        291.8,
        200.1
      ],
      [
        292.2,
        212.5
      ],
      [
        291.0,
        224.8
      ],
      [
        288.3,
        236.9
      ],
      [
        284.8,
        248.8
      ],
      [
        280.9,
        260.6
      ],
      [
        276.4,
        272.2
      ],
      [
        271.2,
        283.5
      ],
      [
        265.5,
        294.5
      ],
      [
        259.0,
        305.0
      ],
      [
        251.6,
        315.0
      ],
      [
        243.2,
        324.2
      ],
      [
        233.8,
        332.2
      ],
      [
        223.3,
        338.9
      ],
      [
        212.0,
        344.0
      ]
    ]
  },
  {
    "id": "R-fissure-post",
    "hemisphere": "right",
    "d": "M 165 178 C 163 224, 168 274, 166 314 C 165 336, 184 352, 212 344",
    "strokeWidth": 3.4,
    "length": 201.5,
    "startOffsetMs": 340,
    "durationMs": 760,
    "carryPulse": true,
    "samples": [
      [
        165.0,
        178.0
      ],
      [
        164.6,
        190.6
      ],
      [
        164.5,
        203.2
      ],
      [
        164.6,
        215.8
      ],
      [
        164.9,
        228.4
      ],
      [
        165.3,
        240.9
      ],
      [
        165.7,
        253.5
      ],
      [
        166.1,
        266.1
      ],
      [
        166.3,
        278.7
      ],
      [
        166.5,
        291.3
      ],
      [
        166.4,
        303.9
      ],
      [
        166.0,
        316.5
      ],
      [
        168.7,
        328.7
      ],
      [
        176.1,
        338.7
      ],
      [
        187.2,
        344.6
      ],
      [
        199.6,
        346.1
      ],
      [
        212.0,
        344.0
      ]
    ]
  },
  {
    "id": "R-central",
    "hemisphere": "right",
    "d": "M 168 172 C 186 176, 198 162, 216 168 C 234 174, 248 158, 266 158 C 276 158, 282 168, 286 176",
    "strokeWidth": 2.9,
    "length": 129.3,
    "startOffsetMs": 410,
    "durationMs": 700,
    "carryPulse": true,
    "samples": [
      [
        168.0,
        172.0
      ],
      [
        176.0,
        172.7
      ],
      [
        184.0,
        171.5
      ],
      [
        191.8,
        169.3
      ],
      [
        199.6,
        167.3
      ],
      [
        207.6,
        166.5
      ],
      [
        215.6,
        167.9
      ],
      [
        223.5,
        169.3
      ],
      [
        231.5,
        168.4
      ],
      [
        239.2,
        166.0
      ],
      [
        246.6,
        162.9
      ],
      [
        254.2,
        160.0
      ],
      [
        262.1,
        158.2
      ],
      [
        270.1,
        158.6
      ],
      [
        277.0,
        162.7
      ],
      [
        282.0,
        169.0
      ],
      [
        286.0,
        176.0
      ]
    ]
  },
  {
    "id": "R-precentral",
    "hemisphere": "right",
    "d": "M 176 136 C 194 130, 206 146, 224 138 C 242 130, 248 114, 268 118",
    "strokeWidth": 2.5,
    "length": 99.1,
    "startOffsetMs": 610,
    "durationMs": 620,
    "carryPulse": false
  },
  {
    "id": "R-postcentral",
    "hemisphere": "right",
    "d": "M 172 206 C 192 202, 200 220, 222 214 C 244 208, 254 192, 272 200 C 282 204, 286 216, 290 228",
    "strokeWidth": 2.5,
    "length": 140.0,
    "startOffsetMs": 650,
    "durationMs": 660,
    "carryPulse": true,
    "samples": [
      [
        172.0,
        206.0
      ],
      [
        180.7,
        205.6
      ],
      [
        189.2,
        207.7
      ],
      [
        197.2,
        211.2
      ],
      [
        205.4,
        214.2
      ],
      [
        214.0,
        215.2
      ],
      [
        222.7,
        213.8
      ],
      [
        230.9,
        210.9
      ],
      [
        238.7,
        207.0
      ],
      [
        246.4,
        202.8
      ],
      [
        254.4,
        199.2
      ],
      [
        263.0,
        197.8
      ],
      [
        271.4,
        199.8
      ],
      [
        278.7,
        204.6
      ],
      [
        283.6,
        211.7
      ],
      [
        287.1,
        219.7
      ],
      [
        290.0,
        228.0
      ]
    ]
  },
  {
    "id": "R-front-med-1",
    "hemisphere": "right",
    "d": "M 168 96 C 184 94, 188 114, 202 112 C 216 110, 212 88, 198 80 C 186 74, 184 56, 194 46",
    "strokeWidth": 2.5,
    "length": 119.8,
    "startOffsetMs": 690,
    "durationMs": 720,
    "carryPulse": true,
    "samples": [
      [
        168.0,
        96.0
      ],
      [
        175.4,
        96.7
      ],
      [
        181.8,
        100.5
      ],
      [
        187.4,
        105.5
      ],
      [
        193.2,
        110.2
      ],
      [
        200.3,
        112.1
      ],
      [
        207.3,
        109.7
      ],
      [
        210.6,
        103.2
      ],
      [
        210.0,
        95.8
      ],
      [
        207.0,
        88.9
      ],
      [
        202.3,
        83.2
      ],
      [
        196.2,
        78.9
      ],
      [
        190.9,
        73.6
      ],
      [
        188.1,
        66.7
      ],
      [
        187.7,
        59.3
      ],
      [
        189.7,
        52.1
      ],
      [
        194.0,
        46.0
      ]
    ]
  },
  {
    "id": "R-front-ant",
    "hemisphere": "right",
    "d": "M 226 42 C 216 54, 228 66, 220 80 C 214 90, 228 96, 236 86",
    "strokeWidth": 2.3,
    "length": 67.1,
    "startOffsetMs": 1020,
    "durationMs": 560,
    "carryPulse": false
  },
  {
    "id": "R-front-lat",
    "hemisphere": "right",
    "d": "M 272 98 C 254 100, 250 82, 236 86 C 228 94, 240 112, 252 116",
    "strokeWidth": 2.3,
    "length": 78.1,
    "startOffsetMs": 1100,
    "durationMs": 560,
    "carryPulse": false
  },
  {
    "id": "R-front-curl",
    "hemisphere": "right",
    "d": "M 166 58 C 178 60, 180 74, 172 80",
    "strokeWidth": 2.1,
    "length": 29.1,
    "startOffsetMs": 1180,
    "durationMs": 380,
    "carryPulse": false
  },
  {
    "id": "R-intraparietal",
    "hemisphere": "right",
    "d": "M 206 216 C 202 238, 222 248, 214 270 C 206 288, 186 284, 180 266 C 176 254, 168 250, 166 250",
    "strokeWidth": 2.6,
    "length": 124.6,
    "startOffsetMs": 900,
    "durationMs": 720,
    "carryPulse": true,
    "samples": [
      [
        206.0,
        216.0
      ],
      [
        205.5,
        223.8
      ],
      [
        206.9,
        231.4
      ],
      [
        209.6,
        238.7
      ],
      [
        212.7,
        245.8
      ],
      [
        215.1,
        253.2
      ],
      [
        215.9,
        260.9
      ],
      [
        214.5,
        268.6
      ],
      [
        210.8,
        275.4
      ],
      [
        204.8,
        280.2
      ],
      [
        197.2,
        281.6
      ],
      [
        189.9,
        279.1
      ],
      [
        184.2,
        273.9
      ],
      [
        180.4,
        267.1
      ],
      [
        177.4,
        260.0
      ],
      [
        172.6,
        253.9
      ],
      [
        166.0,
        250.0
      ]
    ]
  },
  {
    "id": "R-temp-par",
    "hemisphere": "right",
    "d": "M 278 262 C 260 258, 256 238, 240 242 C 226 246, 234 270, 246 278 C 256 284, 248 302, 232 300",
    "strokeWidth": 2.4,
    "length": 123.9,
    "startOffsetMs": 1220,
    "durationMs": 680,
    "carryPulse": false
  },
  {
    "id": "R-occipital-1",
    "hemisphere": "right",
    "d": "M 214 270 C 226 290, 206 304, 212 324 C 214 334, 212 340, 212 344",
    "strokeWidth": 2.4,
    "length": 75.9,
    "startOffsetMs": 1400,
    "durationMs": 580,
    "carryPulse": false
  },
  {
    "id": "R-occipital-2",
    "hemisphere": "right",
    "d": "M 168 296 C 184 294, 186 314, 198 318 C 206 320, 200 334, 190 338",
    "strokeWidth": 2.2,
    "length": 65.7,
    "startOffsetMs": 1480,
    "durationMs": 520,
    "carryPulse": false
  },
  {
    "id": "R-occipital-lat",
    "hemisphere": "right",
    "d": "M 254 310 C 240 306, 238 322, 226 324",
    "strokeWidth": 2.1,
    "length": 32.9,
    "startOffsetMs": 1540,
    "durationMs": 420,
    "carryPulse": false
  }
];

export const ALL_CORTICAL_PATHS: readonly CorticalPathSpec[] = [
  ...LEFT_HEMISPHERE_PATHS,
  ...RIGHT_HEMISPHERE_PATHS,
];
