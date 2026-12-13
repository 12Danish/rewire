# Rewire — Brand Identity & UI Design System

## 1. Product Context

Rewire is a premium mobile cognitive fitness application designed to help people strengthen independent thinking, exercise their cognitive abilities, develop critical reasoning, and reduce their overdependence on artificial intelligence.

The application combines a contemporary intellectual magazine, an interactive cognitive playground, and a premium fitness application for the mind.

**Core design philosophy:**
- Intelligent without feeling academic
- Playful without feeling childish
- Minimalist without feeling boring
- Scientific in inspiration, human in expression

---

## 2. Visual Direction

**Contemporary Bauhaus Editorial + Noodle (Editorial Mascot & Cartoons)**

- Bauhaus-inspired flat geometric artwork (circles, concentric rings, parallel lines, waves, arches)
- Swiss modernist typography & strong hierarchy
- Warm, paper-like cream backgrounds (`#F5F0E6`)
- Bold, flat primary colors (Cobalt Blue, Mustard Yellow, Vermilion Red)
- Generous negative space and flat minimalist components (no heavy shadows or gradients)
- **Noodle** (our retro ink-and-cobalt brain mascot) and tasteful cartoon moments woven into onboarding, coaching tips, stage celebrations, and paywall nudges to bring warmth and personality.

---

## 3. Brand Wordmark

Always rendered as: **`rewire.`**

- Font family: Arial / Helvetica / Inter Bold (`700`)
- Entirely lowercase, mandatory full stop in Ink Black (`#171717`)
- Tight letter spacing (`-0.05em`), line height `1.0`
- Purely typographic—never capitalize, remove the full stop, recolor the dot, or add gradients/shadows.

---

## 4. Approved Color Tokens

```typescript
export const colors = {
  brand: {
    cream: '#F5F0E6',
    ink: '#171717',
    cobalt: '#243BC5',
    mustard: '#E5B94B',
    vermilion: '#D94A38',
    stone: '#E5DFD2',
  },
  background: {
    primary: '#F5F0E6',
    secondary: '#E5DFD2',
    surface: '#FAF7EF',
  },
  text: {
    primary: '#171717',
    secondary: '#53534D',
    muted: '#77776F',
    inverse: '#FFFFFF',
  },
  interactive: {
    primary: '#243BC5',
    primaryPressed: '#1C2FA5',
    primarySubtle: '#E0E4F7',
    disabled: '#D8D3C8',
  },
  border: {
    default: '#D8D3C8',
    active: '#243BC5',
  },
  feedback: {
    success: '#287A50',
    error: '#B53629',
  },
};
```

**Target surface balance:** 65–75% cream & warm neutrals, 10–15% ink black, 10–15% cobalt interactive elements, 5–10% mustard & vermilion accents.

---

## 5. Spacing & Typography Scale

```typescript
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
  '5xl': 64,
};
```

| Element | Size | Weight | Line Height |
|---|---:|---:|---:|
| Introductory wordmark | 64–88 | 700 | 1.0 |
| Standard wordmark | 26–32 | 700 | 1.0 |
| Hero heading | 36–44 | 700 | 1.1 |
| Page heading | 28–32 | 700 | 1.2 |
| Section heading | 22–24 | 700 | 1.25 |
| Card heading | 18–20 | 600–700 | 1.3 |
| Exercise question | 20–24 | 600–700 | 1.4 |
| Body text | 15–16 | 400 | 1.5 |
| Supporting text | 14 | 400 | 1.5 |
| Button text | 15–16 | 600–700 | 1.25 |
| Caption | 12–13 | 400–500 | 1.4 |
| Large statistics | 36–48 | 700 | 1.1 |

---

## 6. Approved Brand Messaging

- **Brand name:** `rewire.`
- **Primary tagline:** `The art of thinking.`
- **Supporting statement:** `In a world full of artificial intelligence, rediscover your own.`
- **Primary onboarding CTA:** `Rewire your mind`
- **Monetization tagline:** `Pay once. Think for life.`
- **Mascot:** `Noodle`

---

## 7. Visual Reference Assets

- Hero Bauhaus Reference: `docs/assets/bauhaus-reference.png`
- Mascot (Noodle): `docs/assets/noodle.jpg`
