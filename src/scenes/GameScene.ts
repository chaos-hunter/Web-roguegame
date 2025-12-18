import Phaser from 'phaser';
import { Map } from 'rot-js';
import { TILE_SIZE, FONT_SIZE, COLORS } from '../Constants';

type Entity = {
    x: number;
    y: number;
    symbol: string;
    hp?: number;
    maxHp?: number;
    name?: string;
    text: Phaser.GameObjects.Text;
};

export default class GameScene extends Phaser.Scene {
    private player!: Phaser.GameObjects.Text;
    private playerStats = { hp: 100, maxHp: 100, level: 1, xp: 0, invincibleUntil: 0 };

    private map: { [key: string]: string } = {}; // '.' = floor, '#' = wall (implicit)
    private monsters: Entity[] = [];
    private items: Entity[] = [];
    private stairs!: Entity;

    private uiText!: Phaser.GameObjects.Text;
    private msgLog!: Phaser.GameObjects.Text;

    private isPaused = false;
    private pauseGroup!: Phaser.GameObjects.Group;

    constructor() {
        super('GameScene');
    }

    create() {
        // UI Initialization
        this.uiText = this.add.text(10, 10, '', {
            fontFamily: 'monospace', fontSize: '16px', color: '#ffffff', backgroundColor: '#000000aa'
        }).setScrollFactor(0).setDepth(10);

        this.msgLog = this.add.text(10, 550, 'Welcome to Rogue Reborn!', {
            fontFamily: 'monospace', fontSize: '14px', color: '#ffff00', backgroundColor: '#000000aa'
        }).setScrollFactor(0).setDepth(10);

        // Pause Menu Group
        this.pauseGroup = this.add.group();

        this.startLevel();
        this.updateUI();

        this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
            if (event.code === 'Escape') {
                this.togglePause();
            } else if (this.isPaused) {
                this.handlePauseInput(event);
            } else {
                this.handleInput(event);
            }
        });
    }

    update() {
        if (this.isPaused) return;

        // Check invincibility timer for UI
        if (this.playerStats.invincibleUntil > 0 && Date.now() > this.playerStats.invincibleUntil) {
            this.playerStats.invincibleUntil = 0;
            this.log('Invincibility wore off.');
            this.updateUI();
        }
    }

    private togglePause() {
        this.isPaused = !this.isPaused;

        if (this.isPaused) {
            // Show Menu
            const cam = this.cameras.main;
            const overlay = this.add.rectangle(cam.worldView.x + 400, cam.worldView.y + 300, 800, 600, 0x000000, 0.7).setDepth(100);
            const title = this.add.text(cam.worldView.x + 400, cam.worldView.y + 200, 'PAUSED', {
                fontSize: '40px', color: '#fff', fontFamily: 'monospace'
            }).setOrigin(0.5).setDepth(101);

            const sub = this.add.text(cam.worldView.x + 400, cam.worldView.y + 300, 'Press [C] to Continue\nPress [Q] to Quit', {
                fontSize: '20px', color: '#aaa', fontFamily: 'monospace', align: 'center'
            }).setOrigin(0.5).setDepth(101);

            this.pauseGroup.add(overlay);
            this.pauseGroup.add(title);
            this.pauseGroup.add(sub);
        } else {
            // Hide Menu
            this.pauseGroup.clear(true, true);
        }
    }

    private handlePauseInput(event: KeyboardEvent) {
        if (event.code === 'KeyC') { // Escape is handled globally
            this.togglePause();
        } else if (event.code === 'KeyQ') {
            window.location.reload(); // Quit to "Main Menu" (Reload)
        }
    }

    private startLevel() {
        this.children.removeAll();
        this.monsters = [];
        this.items = [];
        this.map = {};

        if (this.uiText) this.add.existing(this.uiText);
        if (this.msgLog) this.add.existing(this.msgLog);

        this.generateMap();
        this.spawnEntities();
        this.createPlayer();

        this.cameras.main.startFollow(this.player);
        this.cameras.main.setBackgroundColor('#111');
        this.log(`Entered Dungeon Level ${this.playerStats.level}`);
        this.updateUI();
    }

    private generateMap() {
        const digger = new Map.Digger(50, 50);
        digger.create((x, y, value) => {
            if (value === 0) {
                const key = `${x},${y}`;
                this.map[key] = '.';
                this.add.text(x * TILE_SIZE, y * TILE_SIZE, '.', {
                    fontFamily: 'monospace', fontSize: `${FONT_SIZE}px`, color: COLORS.FLOOR
                }).setOrigin(0.5);
            }
        });

        for (const key in this.map) {
            const [x, y] = key.split(',').map(Number);
            this.checkAndAddWall(x + 1, y);
            this.checkAndAddWall(x - 1, y);
            this.checkAndAddWall(x, y + 1);
            this.checkAndAddWall(x, y - 1);
        }
    }

    private checkAndAddWall(x: number, y: number) {
        const key = `${x},${y}`;
        if (!this.map[key]) {
            this.add.text(x * TILE_SIZE, y * TILE_SIZE, '#', {
                fontFamily: 'monospace', fontSize: `${FONT_SIZE}px`, color: COLORS.WALL
            }).setOrigin(0.5).setDepth(-1);
        }
    }

    private spawnEntities() {
        const floors = Object.keys(this.map);
        const getRandomFloor = () => {
            const k = floors[Math.floor(Math.random() * floors.length)];
            const [x, y] = k.split(',').map(Number);
            return { x, y, key: k };
        };

        // Monsters
        for (let i = 0; i < 5 + this.playerStats.level; i++) {
            const pos = getRandomFloor();
            const symbol = Math.random() > 0.5 ? 'G' : 'O';
            const monster = this.add.text(pos.x * TILE_SIZE, pos.y * TILE_SIZE, symbol, {
                fontFamily: 'monospace', fontSize: `${FONT_SIZE}px`, color: COLORS.MONSTER
            }).setOrigin(0.5);

            this.monsters.push({
                x: pos.x, y: pos.y, symbol,
                hp: symbol === 'G' ? 20 : 30, maxHp: symbol === 'G' ? 20 : 30,
                name: symbol === 'G' ? 'Goblin' : 'Orc',
                text: monster
            });
        }

        // Items
        // Potions
        for (let i = 0; i < 3; i++) {
            const pos = getRandomFloor();
            const item = this.add.text(pos.x * TILE_SIZE, pos.y * TILE_SIZE, '!', {
                fontFamily: 'monospace', fontSize: `${FONT_SIZE}px`, color: '#00ffff'
            }).setOrigin(0.5);
            this.items.push({ x: pos.x, y: pos.y, symbol: '!', name: 'Potion', text: item });
        }
        // Star (Invincibility) - Rare
        if (Math.random() > 0.3) {
            const pos = getRandomFloor();
            const item = this.add.text(pos.x * TILE_SIZE, pos.y * TILE_SIZE, '*', {
                fontFamily: 'monospace', fontSize: `${FONT_SIZE}px`, color: '#ffff00'
            }).setOrigin(0.5);
            this.items.push({ x: pos.x, y: pos.y, symbol: '*', name: 'Star', text: item });
        }

        // Stairs
        const sPos = getRandomFloor();
        const stairs = this.add.text(sPos.x * TILE_SIZE, sPos.y * TILE_SIZE, '>', {
            fontFamily: 'monospace', fontSize: `${FONT_SIZE}px`, color: '#ffffff'
        }).setOrigin(0.5);
        this.stairs = { x: sPos.x, y: sPos.y, symbol: '>', name: 'Stairs', text: stairs };
    }

    private createPlayer() {
        const floors = Object.keys(this.map);
        const k = floors[Math.floor(Math.random() * floors.length)];
        const [x, y] = k.split(',').map(Number);

        this.player = this.add.text(x * TILE_SIZE, y * TILE_SIZE, '@', {
            fontFamily: 'monospace', fontSize: `${FONT_SIZE}px`, color: COLORS.PLAYER
        }).setOrigin(0.5).setDepth(5);
    }

    private handleInput(event: KeyboardEvent) {
        if (event.code === 'Escape') {
            this.togglePause();
            return;
        }

        let dx = 0;
        let dy = 0;

        switch (event.code) {
            case 'ArrowUp': case 'KeyW': dy = -1; break;
            case 'ArrowDown': case 'KeyS': dy = 1; break;
            case 'ArrowLeft': case 'KeyA': dx = -1; break;
            case 'ArrowRight': case 'KeyD': dx = 1; break;
            default: return;
        }

        const targetX = Math.round(this.player.x / TILE_SIZE) + dx;
        const targetY = Math.round(this.player.y / TILE_SIZE) + dy;

        // 1. Check Monsters
        const monster = this.monsters.find(m => m.x === targetX && m.y === targetY);
        if (monster) {
            this.attack(monster); // Player turn
            this.enemyTurn();    // Enemy turn response
            return;
        }

        // 2. Check Walls
        if (this.map[`${targetX},${targetY}`] !== '.') {
            return;
        }

        // 3. Move
        this.player.x = targetX * TILE_SIZE;
        this.player.y = targetY * TILE_SIZE;

        // 4. Interactions
        this.checkInteractions(targetX, targetY);

        // Enemy Turn (Movement)
        this.enemyTurn();
    }

    private enemyTurn() {
        const pX = Math.round(this.player.x / TILE_SIZE);
        const pY = Math.round(this.player.y / TILE_SIZE);

        this.monsters.forEach(m => {
            const dist = Math.abs(pX - m.x) + Math.abs(pY - m.y);

            if (dist === 1) {
                // Attack Player
                if (Date.now() < this.playerStats.invincibleUntil) {
                    this.log(`${m.name} hit you but you are invincible!`);
                } else {
                    const dmg = m.symbol === 'G' ? 2 : 5;
                    this.playerStats.hp -= dmg;
                    this.log(`${m.name} hit you for ${dmg} dmg!`);
                    this.cameras.main.shake(100, 0.01); // Juice
                    if (this.playerStats.hp <= 0) {
                        this.log('YOU DIED! Resetting all stats and restarting...');
                        // Reset stats
                        this.playerStats = { hp: 100, maxHp: 100, level: 1, xp: 0, invincibleUntil: 0 };
                        this.scene.restart(); // Game Over - Restart at Level 1
                    }
                }
                this.updateUI();
            } else if (dist < 8) {
                // Move towards player (Simple tracking)
                if (Math.random() > 0.3) { // Dumb AI, only moves sometimes
                    let mx = 0, my = 0;
                    if (pX > m.x) mx = 1;
                    else if (pX < m.x) mx = -1;
                    else if (pY > m.y) my = 1;
                    else if (pY < m.y) my = -1;

                    const tx = m.x + mx;
                    const ty = m.y + my;

                    // Allow move if floor and no other monster
                    if (this.map[`${tx},${ty}`] === '.' && !this.monsters.some(o => o.x === tx && o.y === ty)) {
                        m.x = tx;
                        m.y = ty;
                        m.text.x = tx * TILE_SIZE;
                        m.text.y = ty * TILE_SIZE;
                    }
                }
            }
        });
    }

    private attack(target: Entity) {
        const damage = 5;
        target.hp = (target.hp || 0) - damage;
        this.log(`You hit ${target.name} for ${damage} dmg.`);

        this.tweens.add({
            targets: target.text, alpha: 0, duration: 50, yoyo: true, repeat: 1
        });

        if (target.hp <= 0) {
            this.log(`${target.name} died!`);
            target.text.destroy();
            this.monsters = this.monsters.filter(m => m !== target);
            this.playerStats.xp += 10;
            this.updateUI();
        }
    }

    private checkInteractions(x: number, y: number) {
        if (this.stairs.x === x && this.stairs.y === y) {
            this.playerStats.level++;
            this.log('Descended deeper...');
            this.time.delayedCall(500, () => this.startLevel());
            return;
        }

        const itemIndex = this.items.findIndex(i => i.x === x && i.y === y);
        if (itemIndex > -1) {
            const item = this.items[itemIndex];
            if (item.symbol === '!') {
                this.playerStats.hp = Math.min(this.playerStats.maxHp, this.playerStats.hp + 20);
                this.log('You quaffed a potion. HP +20');
            } else if (item.symbol === '*') {
                this.playerStats.invincibleUntil = Date.now() + 10000;
                this.log('Picked up a Star! INVINCIBLE (10s)!');
            }
            item.text.destroy();
            this.items.splice(itemIndex, 1);
            this.updateUI();
        }
    }

    private log(msg: string) {
        this.msgLog.setText(msg);
    }

    private updateUI() {
        const invincible = Date.now() < this.playerStats.invincibleUntil ? '[INVINCIBLE]' : '';
        this.uiText.setText(
            `HP: ${this.playerStats.hp}/${this.playerStats.maxHp} ${invincible}\n` +
            `Lvl: ${this.playerStats.level}\n` +
            `XP: ${this.playerStats.xp}`
        );
        if (invincible) this.uiText.setColor('#ffff00');
        else this.uiText.setColor('#ffffff');
    }
}
