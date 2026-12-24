// The running Chap's drawing, shared by the intro (RunningChap) and the
// onboarding progress road.

// Bird drawn facing right, about 236 x 132 units. Same shape as the Sprint mark.
export const BODY =
  'M240 46 Q222 37 200 34 C197 24 190 20 182 20 Q164 4 143 4 Q160 14 170 22 ' +
  'Q154 15 137 20 Q154 28 165 34 C158 44 150 50 140 52 C130 54 120 54 112 54 ' +
  'L18 29 L31 42 L13 53 L110 76 C118 92 136 98 152 96 C166 94 176 84 180 70 ' +
  'C184 58 192 52 202 48 Q222 47 240 46 Z';
export const BIRD_LEN = 236;

// Run cycle in order: stance, push-off, flight. dy is the body bob.
export const FRAMES = [
  {
    legs: 'M150 94 L141 114 L153 130 M153 130 L165 133 M153 130 L142 134 M142 94 L131 110 L114 103 M114 103 L104 100 M114 103 L108 110',
    dy: 0,
  },
  {
    legs: 'M146 94 L138 113 L121 128 M121 128 L109 125 M121 128 L127 135 M155 92 L172 101 L168 116 M168 116 L179 118 M168 116 L162 123',
    dy: -1,
  },
  {
    legs: 'M156 92 L172 108 L197 112 M197 112 L208 105 M197 112 L190 121 M144 93 L130 112 L106 123 M106 123 L94 119 M106 123 L110 133',
    dy: -4,
  },
];

