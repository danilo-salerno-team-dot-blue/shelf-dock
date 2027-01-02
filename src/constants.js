// SPDX-License-Identifier: GPL-3.0-or-later

// Official GNOME 47–51 org.gnome.desktop.interface accent-color RGB palette
export const GNOME_ACCENT_RGB = {
    blue: [0.21, 0.52, 0.89],
    teal: [0.13, 0.56, 0.64],
    green: [0.23, 0.58, 0.51],
    yellow: [0.78, 0.53, 0.02],
    orange: [0.93, 0.36, 0.00],
    red: [0.90, 0.24, 0.28],
    pink: [0.84, 0.38, 0.60],
    purple: [0.57, 0.25, 0.67],
    slate: [0.44, 0.48, 0.56],
};

export const ANIMATION_TIME_MS = 180;
export const HOVER_ANIMATION_MS = 135;
export const EDGE_TRIGGER_SIZE = 4;
export const MAX_INDICATOR_DOTS = 4;
export const MIN_ICON_SIZE = 12;
export const DEFAULT_ICON_SIZE = 46;
export const SCREEN_EDGE_GUTTER = 20;

export const ACCENT_CLASSES = {
    system: 'gd-accent-system',
    orange: 'gd-accent-orange',
    blue: 'gd-accent-blue',
    neutral: 'gd-accent-neutral',
};

export const STYLE_CLASSES = {
    classic: 'gd-style-classic',
    'shelf-3d': 'gd-style-shelf-3d',
    'shelf-3d-dark': 'gd-style-shelf-3d gd-style-shelf-3d-dark',
    'shelf-wood': 'gd-style-shelf-3d gd-style-shelf-wood',
    'shelf-wood-dark': 'gd-style-shelf-3d gd-style-shelf-3d-dark gd-style-shelf-wood gd-style-shelf-wood-dark',
    'shelf-metal-light': 'gd-style-shelf-3d gd-style-shelf-metal-light',
    'shelf-metal-dark': 'gd-style-shelf-3d gd-style-shelf-3d-dark gd-style-shelf-metal-dark',
    'shelf-matte-light': 'gd-style-shelf-3d gd-style-shelf-matte-light',
    'shelf-matte-dark': 'gd-style-shelf-3d gd-style-shelf-3d-dark gd-style-shelf-matte-dark',
    'classic-light': 'gd-style-classic-light',
    frosted: 'gd-style-frosted',
    'frosted-light': 'gd-style-frosted-light',
    'minimal-dark': 'gd-style-minimal gd-style-minimal-dark',
    'minimal-light': 'gd-style-minimal gd-style-minimal-light',
    'liquid-dark': 'gd-style-liquid gd-style-liquid-dark',
    'liquid-light': 'gd-style-liquid gd-style-liquid-light',
};

export const HOVER_PROFILES = {
    classic: {scale: 1.16, lift: 5},
    'classic-light': {scale: 1.16, lift: 5},
    'shelf-3d': {scale: 1.24, lift: 7},
    'shelf-3d-dark': {scale: 1.24, lift: 7},
    'shelf-wood': {scale: 1.24, lift: 7},
    'shelf-wood-dark': {scale: 1.24, lift: 7},
    'shelf-metal-light': {scale: 1.24, lift: 7},
    'shelf-metal-dark': {scale: 1.24, lift: 7},
    'shelf-matte-light': {scale: 1.24, lift: 7},
    'shelf-matte-dark': {scale: 1.24, lift: 7},
    frosted: {scale: 1.16, lift: 5},
    'frosted-light': {scale: 1.16, lift: 5},
    'minimal-dark': {scale: 1.22, lift: 6},
    'minimal-light': {scale: 1.22, lift: 6},
    'liquid-dark': {scale: 1.44, lift: 14},
    'liquid-light': {scale: 1.44, lift: 14},
};
