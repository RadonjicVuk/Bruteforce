// Sprite sheets adapted to this project. Each row is one animation; all frames have equal dimensions.
export const SHEET_DIR = 'assets/sprites/';
export const SHEETS = {
  "player": {
    "file": "player.png",
    "frame": [
      42,
      54
    ],
    "scale": 0.46,
    "anchor": [
      0.5,
      0.5
    ],
    "faces": "right",
    "anims": {
      "idle": {
        "row": 0,
        "frames": 3,
        "fps": 3
      },
      "walk": {
        "row": 1,
        "frames": 6,
        "fps": 9
      },
      "attack": {
        "row": 2,
        "frames": 6,
        "fps": 20,
        "loop": false
      },
      "hit": {
        "row": 3,
        "frames": 2,
        "fps": 7
      },
      "death": {
        "row": 4,
        "frames": 5,
        "fps": 9,
        "loop": false
      }
    }
  },
  "enemy_basic": {
    "file": "enemy_basic.png",
    "frame": [
      48,
      58
    ],
    "scale": 0.38,
    "anchor": [
      0.5,
      0.5
    ],
    "faces": "right",
    "anims": {
      "idle": {
        "row": 0,
        "frames": 2,
        "fps": 3
      },
      "walk": {
        "row": 1,
        "frames": 8,
        "fps": 9
      },
      "attack": {
        "row": 2,
        "frames": 6,
        "fps": 18,
        "loop": false
      },
      "hit": {
        "row": 3,
        "frames": 2,
        "fps": 7
      },
      "death": {
        "row": 4,
        "frames": 7,
        "fps": 9,
        "loop": false
      }
    }
  },
  "enemy_assault": {
    "file": "enemy_assault.png",
    "frame": [
      80,
      88
    ],
    "scale": 0.32,
    "anchor": [
      0.5,
      0.5
    ],
    "faces": "right",
    "anims": {
      "idle": {
        "row": 0,
        "frames": 2,
        "fps": 3
      },
      "walk": {
        "row": 1,
        "frames": 6,
        "fps": 9
      },
      "attack": {
        "row": 2,
        "frames": 7,
        "fps": 18,
        "loop": false
      },
      "hit": {
        "row": 3,
        "frames": 2,
        "fps": 7
      },
      "death": {
        "row": 4,
        "frames": 8,
        "fps": 9,
        "loop": false
      }
    }
  },
  "miniboss": {
    "file": "miniboss.png",
    "frame": [
      106,
      108
    ],
    "scale": 0.36,
    "anchor": [
      0.5,
      0.5
    ],
    "faces": "right",
    "anims": {
      "idle": {
        "row": 0,
        "frames": 3,
        "fps": 3
      },
      "walk": {
        "row": 1,
        "frames": 8,
        "fps": 9
      },
      "attack": {
        "row": 2,
        "frames": 6,
        "fps": 18,
        "loop": false
      },
      "hit": {
        "row": 3,
        "frames": 2,
        "fps": 7
      },
      "death": {
        "row": 4,
        "frames": 9,
        "fps": 9,
        "loop": false
      }
    }
  },
  "boss": {
    "file": "boss.png",
    "frame": [
      148,
      126
    ],
    "scale": 0.55,
    "anchor": [
      0.5,
      0.5
    ],
    "faces": "right",
    "anims": {
      "idle": {
        "row": 0,
        "frames": 2,
        "fps": 3
      },
      "walk": {
        "row": 1,
        "frames": 4,
        "fps": 9
      },
      "attack": {
        "row": 2,
        "frames": 4,
        "fps": 18,
        "loop": false
      },
      "hit": {
        "row": 3,
        "frames": 2,
        "fps": 7
      },
      "death": {
        "row": 4,
        "frames": 8,
        "fps": 9,
        "loop": false
      }
    }
  }
};
