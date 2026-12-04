// Sprite atlas configuration. Each animation is one uniform row.
export const SHEET_DIR = 'assets/sprites/';
export const SHEETS = {
  "battle_droid": {
    "file": "battle_droid.png",
    "frame": [
      134,
      85
    ],
    "scale": 0.43,
    "anchor": [
      0.5,
      0.6529
    ],
    "faces": "left",
    "anims": {
      "idle": {
        "row": 0,
        "frames": 3,
        "fps": 4,
        "loop": true
      },
      "walk": {
        "row": 1,
        "frames": 9,
        "fps": 12,
        "loop": true
      },
      "attack": {
        "row": 2,
        "frames": 8,
        "fps": 16,
        "loop": false
      },
      "hit": {
        "row": 3,
        "frames": 8,
        "fps": 16,
        "loop": false
      },
      "death": {
        "row": 4,
        "frames": 10,
        "fps": 12,
        "loop": false
      },
      "knockdown": {
        "row": 5,
        "frames": 13,
        "fps": 15,
        "loop": false
      }
    }
  },
  "assault_droid": {
    "file": "assault_droid.png",
    "frame": [
      116,
      117
    ],
    "scale": 0.43,
    "anchor": [
      0.5,
      0.6838
    ],
    "faces": "right",
    "anims": {
      "idle": {
        "row": 0,
        "frames": 3,
        "fps": 4,
        "loop": true
      },
      "walk": {
        "row": 1,
        "frames": 6,
        "fps": 12,
        "loop": true
      },
      "attack": {
        "row": 2,
        "frames": 13,
        "fps": 18,
        "loop": false
      },
      "shoot": {
        "row": 3,
        "frames": 7,
        "fps": 14,
        "loop": false
      },
      "hit": {
        "row": 4,
        "frames": 3,
        "fps": 13,
        "loop": false
      },
      "death": {
        "row": 5,
        "frames": 12,
        "fps": 13,
        "loop": false
      },
      "knockdown": {
        "row": 6,
        "frames": 15,
        "fps": 15,
        "loop": false
      }
    }
  },
  "super_battle_droid": {
    "file": "super_battle_droid.png",
    "frame": [
      124,
      88
    ],
    "scale": 0.48,
    "anchor": [
      0.5,
      0.6591
    ],
    "faces": "left",
    "anims": {
      "idle": {
        "row": 0,
        "frames": 3,
        "fps": 4,
        "loop": true
      },
      "walk": {
        "row": 1,
        "frames": 8,
        "fps": 12,
        "loop": true
      },
      "attack": {
        "row": 2,
        "frames": 11,
        "fps": 17,
        "loop": false
      },
      "hit": {
        "row": 3,
        "frames": 8,
        "fps": 15,
        "loop": false
      },
      "death": {
        "row": 4,
        "frames": 11,
        "fps": 12,
        "loop": false
      },
      "knockdown": {
        "row": 5,
        "frames": 14,
        "fps": 15,
        "loop": false
      }
    }
  },
  "neimoidian_guard": {
    "file": "neimoidian_guard.png",
    "frame": [
      128,
      99
    ],
    "scale": 0.43,
    "anchor": [
      0.5,
      0.702
    ],
    "faces": "right",
    "anims": {
      "idle": {
        "row": 0,
        "frames": 2,
        "fps": 4,
        "loop": true
      },
      "walk": {
        "row": 1,
        "frames": 8,
        "fps": 11,
        "loop": true
      },
      "run": {
        "row": 2,
        "frames": 8,
        "fps": 13,
        "loop": true
      },
      "attack": {
        "row": 3,
        "frames": 15,
        "fps": 18,
        "loop": false
      },
      "hit": {
        "row": 4,
        "frames": 5,
        "fps": 13,
        "loop": false
      },
      "death": {
        "row": 5,
        "frames": 10,
        "fps": 11,
        "loop": false
      },
      "knockdown": {
        "row": 6,
        "frames": 14,
        "fps": 15,
        "loop": false
      }
    }
  },
  "magnaguard": {
    "file": "magnaguard.png",
    "frame": [
      228,
      102
    ],
    "scale": 0.48,
    "anchor": [
      0.5,
      0.6176
    ],
    "faces": "left",
    "anims": {
      "idle": {
        "row": 0,
        "frames": 4,
        "fps": 5,
        "loop": true
      },
      "walk": {
        "row": 1,
        "frames": 8,
        "fps": 11,
        "loop": true
      },
      "attack": {
        "row": 2,
        "frames": 7,
        "fps": 13,
        "loop": false
      },
      "heavy": {
        "row": 3,
        "frames": 7,
        "fps": 13,
        "loop": false
      },
      "hit": {
        "row": 4,
        "frames": 7,
        "fps": 15,
        "loop": false
      },
      "death": {
        "row": 5,
        "frames": 11,
        "fps": 12,
        "loop": false
      },
      "knockdown": {
        "row": 6,
        "frames": 16,
        "fps": 16,
        "loop": false
      }
    }
  },
  "destroyer_droid": {
    "file": "destroyer_droid.png",
    "frame": [
      114,
      92
    ],
    "scale": 0.54,
    "anchor": [
      0.5,
      0.6793
    ],
    "faces": "left",
    "anims": {
      "idle": {
        "row": 0,
        "frames": 4,
        "fps": 5,
        "loop": true
      },
      "walk": {
        "row": 1,
        "frames": 3,
        "fps": 12,
        "loop": true
      },
      "deploy": {
        "row": 2,
        "frames": 2,
        "fps": 12,
        "loop": false
      },
      "attack": {
        "row": 3,
        "frames": 9,
        "fps": 16,
        "loop": false
      },
      "shield": {
        "row": 4,
        "frames": 5,
        "fps": 12,
        "loop": false
      },
      "hit": {
        "row": 5,
        "frames": 7,
        "fps": 15,
        "loop": false
      },
      "death": {
        "row": 6,
        "frames": 9,
        "fps": 11,
        "loop": false
      }
    }
  },
  "hailfire_droid": {
    "file": "hailfire_droid.png",
    "frame": [
      140,
      126
    ],
    "scale": 0.73,
    "anchor": [
      0.5,
      0.5714
    ],
    "faces": "right",
    "anims": {
      "idle": {
        "row": 0,
        "frames": 1,
        "fps": 4,
        "loop": true
      },
      "walk": {
        "row": 1,
        "frames": 4,
        "fps": 10,
        "loop": true
      },
      "stop": {
        "row": 2,
        "frames": 4,
        "fps": 10,
        "loop": false
      },
      "attack": {
        "row": 3,
        "frames": 5,
        "fps": 10,
        "loop": false
      },
      "hit": {
        "row": 4,
        "frames": 4,
        "fps": 12,
        "loop": false
      },
      "death": {
        "row": 5,
        "frames": 9,
        "fps": 10,
        "loop": false
      }
    }
  },
  "vulture_droid": {
    "file": "vulture_droid.png",
    "frame": [
      224,
      139
    ],
    "scale": 0.51,
    "anchor": [
      0.5,
      0.6043
    ],
    "faces": "right",
    "anims": {
      "idle": {
        "row": 0,
        "frames": 1,
        "fps": 4,
        "loop": true
      },
      "walk": {
        "row": 1,
        "frames": 6,
        "fps": 10,
        "loop": true
      },
      "attack": {
        "row": 2,
        "frames": 6,
        "fps": 13,
        "loop": false
      },
      "fly": {
        "row": 3,
        "frames": 1,
        "fps": 6,
        "loop": true
      },
      "fly_attack": {
        "row": 4,
        "frames": 3,
        "fps": 12,
        "loop": false
      },
      "fly_hit": {
        "row": 5,
        "frames": 8,
        "fps": 14,
        "loop": false
      },
      "hit": {
        "row": 6,
        "frames": 7,
        "fps": 12,
        "loop": false
      },
      "death": {
        "row": 7,
        "frames": 9,
        "fps": 10,
        "loop": false
      }
    }
  },
  "player": {
    "file": "player.png",
    "frame": [
      110,
      74
    ],
    "scale": 0.42,
    "anchor": [
      0.5,
      0.5338
    ],
    "faces": "right",
    "anims": {
      "idle": {
        "row": 0,
        "frames": 5,
        "fps": 5,
        "loop": true
      },
      "walk": {
        "row": 1,
        "frames": 13,
        "fps": 12,
        "loop": true
      },
      "attack": {
        "row": 2,
        "frames": 13,
        "fps": 28,
        "loop": false
      },
      "hit": {
        "row": 3,
        "frames": 9,
        "fps": 15,
        "loop": false
      },
      "death": {
        "row": 4,
        "frames": 9,
        "fps": 10,
        "loop": false
      }
    }
  }
};
