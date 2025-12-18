# Rogue Reborn

Rogue Reborn is a classic-style roguelike dungeon crawler built with modern web technologies. Explore procedurally generated dungeons, fight monsters, collect items, and descend as deep as you can!

## Features

-   **Procedural Generation**: Every playthrough offers a unique dungeon layout using cellular automata algorithms.
-   **Turn-Based Combat**: Strategic combat where enemies move only when you do.
-   **Entities**:
    -   **Player (@)**: You, the hero.
    -   **Monsters**: Goblins (G) and Orcs (O).
    -   **Items**: Health Potions (!) and Invincibility Stars (*).
-   **Progression**: Gain XP, level up, and go deeper into the dungeon to increase difficulty.
-   **UI**: Real-time stats display (HP, Level, XP) and un-intrusive message log.

## Tools & Technologies Used

This project leverages the following tools:

-   **[TypeScript](https://www.typescriptlang.org/)**: For type-safe code and better developer experience.
-   **[Vite](https://vitejs.dev/)**: Next Generation Frontend Tooling for fast development and building.
-   **[Phaser 3](https://phaser.io/)**: A fast, free, and fun open source framework for Canvas and WebGL powered browser games.
-   **[rot.js](https://ondras.github.io/rot.js/hp/)**: A set of JavaScript libraries, designed to help with a roguelike development (used here for map generation).

## Getting Started

### Prerequisites

-   [Node.js](https://nodejs.org/) (latest LTS recommended)
-   npm (comes with Node.js)

### Installation

1.  Clone the repository:
    ```bash
    git clone <repository-url>
    ```
2.  Navigate to the project directory:
    ```bash
    cd rogue-reborn
    ```
3.  Install dependencies:
    ```bash
    npm install
    ```

### How to Run

To start the development server:

```bash
npm run dev
```

Open your browser and navigate to `http://localhost:5173` (or the URL shown in your terminal).

To build for production:

```bash
npm run build
```

To preview the production build:

```bash
npm run preview
```

## Controls

-   **Movement**: `Arrow Keys` or `W`, `A`, `S`, `D`.
-   **Attack**: Move into a monster to attack it.
-   **Pause**: `Escape`.
-   **Pause Menu**:
    -   `C`: Continue
    -   `Q`: Quit (Reloads the game)

