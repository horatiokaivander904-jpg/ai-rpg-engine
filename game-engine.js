// Game Engine - Main Controller
class RPGGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Game State
        this.gameState = {
            currentScreen: 'world', // world, battle, menu
            isInBattle: false,
            isPaused: false,
            gameTime: 0
        };

        // Player Data
        this.player = {
            name: 'Hero',
            level: 1,
            exp: 0,
            expNeeded: 100,
            hp: 100,
            maxHp: 100,
            mp: 50,
            maxMp: 50,
            atk: 10,
            def: 5,
            spd: 8,
            gold: 0,
            x: 400,
            y: 250,
            inventory: []
        };

        // Current Location
        this.currentLocation = {
            name: 'Starter Village',
            description: 'A peaceful village where your adventure begins',
            npc: [],
            enemies: []
        };

        this.initializeGame();
        this.setupEventListeners();
        this.gameLoop();
    }

    initializeGame() {
        // Add starting items
        this.player.inventory = [
            { id: 1, name: 'Potion', type: 'consumable', icon: '🧪' },
            { id: 2, name: 'Sword', type: 'weapon', icon: '⚔️' },
            { id: 3, name: 'Shield', type: 'armor', icon: '🛡️' }
        ];

        this.updateUI();
    }

    setupEventListeners() {
        // Action Buttons
        document.getElementById('explorBtn').addEventListener('click', () => this.explore());
        document.getElementById('restBtn').addEventListener('click', () => this.rest());
        document.getElementById('saveBtn').addEventListener('click', () => this.saveGame());

        // Player Name Change
        document.getElementById('playerName').addEventListener('change', (e) => {
            this.player.name = e.target.value;
        });

        // Canvas Click for NPC interaction
        this.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));

        // Battle Buttons
        document.getElementById('attackBtn').addEventListener('click', () => this.battleAttack());
        document.getElementById('skillBtn').addEventListener('click', () => this.battleSkill());
        document.getElementById('itemBtn').addEventListener('click', () => this.battleUseItem());
        document.getElementById('fleeBtn').addEventListener('click', () => this.battleFlee());
    }

    explore() {
        const locations = [
            {
                name: 'Dark Forest',
                description: 'A mysterious forest filled with unknown dangers...',
                enemies: ['Goblin', 'Wolf', 'Skeleton'],
                chance: 0.6
            },
            {
                name: 'Ancient Ruins',
                description: 'Remnants of an ancient civilization',
                enemies: ['Mummy', 'Ghost', 'Demon'],
                chance: 0.5
            },
            {
                name: 'Mountain Peak',
                description: 'A tall mountain with a mysterious cave',
                enemies: ['Dragon', 'Phoenix', 'Stone Golem'],
                chance: 0.4
            }
        ];

        const randomLocation = locations[Math.floor(Math.random() * locations.length)];
        this.currentLocation = randomLocation;

        // Chance to encounter enemy
        if (Math.random() < randomLocation.chance) {
            const enemyName = randomLocation.enemies[Math.floor(Math.random() * randomLocation.enemies.length)];
            this.startBattle(enemyName);
        } else {
            this.showDialog(`Anda tiba di ${randomLocation.name}. Tempat ini terlihat aman.`);
            this.updateUI();
        }
    }

    rest() {
        this.player.hp = this.player.maxHp;
        this.player.mp = this.player.maxMp;
        this.showDialog('Anda telah beristirahat dan pulih kembali!');
        this.updateUI();
    }

    startBattle(enemyName) {
        this.gameState.isInBattle = true;
        
        // Create Enemy
        this.enemy = {
            name: enemyName,
            level: Math.floor(this.player.level + Math.random() * 2),
            hp: Math.floor(20 + this.player.level * 10),
            maxHp: Math.floor(20 + this.player.level * 10),
            atk: Math.floor(5 + this.player.level * 2),
            def: Math.floor(2 + this.player.level),
            exp: Math.floor(50 * this.enemy?.level || 1)
        };

        this.battleLog = [];
        this.showBattleModal();
        this.updateBattleUI();
    }

    battleAttack() {
        const playerDamage = Math.floor(this.player.atk + Math.random() * 5 - this.enemy.def);
        const actualDamage = Math.max(1, playerDamage);
        
        this.enemy.hp -= actualDamage;
        this.addBattleLog(`You dealt ${actualDamage} damage!`, 'damage');

        if (this.enemy.hp <= 0) {
            this.battleWin();
            return;
        }

        // Enemy attack back
        setTimeout(() => this.enemyAttack(), 800);
    }

    enemyAttack() {
        const enemyDamage = Math.floor(this.enemy.atk + Math.random() * 5 - this.player.def);
        const actualDamage = Math.max(1, enemyDamage);
        
        this.player.hp -= actualDamage;
        this.addBattleLog(`${this.enemy.name} dealt ${actualDamage} damage!`, 'damage');
        this.updateBattleUI();

        if (this.player.hp <= 0) {
            this.battleLose();
        }
    }

    battleSkill() {
        if (this.player.mp < 20) {
            this.addBattleLog('Not enough MP!', 'damage');
            return;
        }

        this.player.mp -= 20;
        const skillDamage = Math.floor(this.player.atk * 1.5 + Math.random() * 10);
        this.enemy.hp -= skillDamage;
        this.addBattleLog(`You used Fireball! ${skillDamage} damage!`, 'critical');

        if (this.enemy.hp <= 0) {
            this.battleWin();
            return;
        }

        setTimeout(() => this.enemyAttack(), 800);
    }

    battleUseItem() {
        const potions = this.player.inventory.filter(item => item.type === 'consumable');
        if (potions.length > 0) {
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + 30);
            this.addBattleLog('Used Potion! HP recovered!', 'heal');
            this.updateBattleUI();
            
            setTimeout(() => this.enemyAttack(), 800);
        }
    }

    battleFlee() {
        if (Math.random() < 0.5) {
            this.addBattleLog('Successfully escaped!', 'heal');
            setTimeout(() => this.endBattle(), 1000);
        } else {
            this.addBattleLog('Could not escape!', 'damage');
            setTimeout(() => this.enemyAttack(), 800);
        }
    }

    battleWin() {
        const expGain = this.enemy.exp;
        this.player.exp += expGain;
        this.player.gold += Math.floor(Math.random() * 50) + 20;

        this.addBattleLog(`Victory! Gained ${expGain} EXP and gold!`, 'heal');

        // Level up check
        if (this.player.exp >= this.player.expNeeded) {
            this.levelUp();
        }

        setTimeout(() => this.endBattle(), 2000);
    }

    levelUp() {
        this.player.level++;
        this.player.exp = 0;
        this.player.expNeeded = Math.floor(this.player.expNeeded * 1.2);
        this.player.maxHp += 20;
        this.player.hp = this.player.maxHp;
        this.player.maxMp += 10;
        this.player.mp = this.player.maxMp;
        this.player.atk += 3;
        this.player.def += 2;

        this.addBattleLog(`LEVEL UP! Now level ${this.player.level}!`, 'critical');
    }

    battleLose() {
        this.addBattleLog('You were defeated...', 'damage');
        this.player.hp = this.player.maxHp;
        this.player.gold = Math.floor(this.player.gold * 0.5);

        setTimeout(() => this.endBattle(), 2000);
    }

    endBattle() {
        this.gameState.isInBattle = false;
        this.hideBattleModal();
        this.showDialog('Battle ended!');
        this.updateUI();
    }

    addBattleLog(message, type = 'normal') {
        this.battleLog.push({ message, type });
        const logElement = document.getElementById('battleLog');
        const p = document.createElement('p');
        p.className = type;
        p.textContent = message;
        logElement.appendChild(p);
        logElement.scrollTop = logElement.scrollHeight;
    }

    showBattleModal() {
        document.getElementById('battleModal').classList.remove('hidden');
    }

    hideBattleModal() {
        document.getElementById('battleModal').classList.add('hidden');
    }

    updateBattleUI() {
        // Player Stats
        document.getElementById('playerBattleName').textContent = this.player.name;
        const playerHpPercent = (this.player.hp / this.player.maxHp) * 100;
        document.getElementById('playerBattleHp').style.width = playerHpPercent + '%';
        document.getElementById('playerBattleHpText').textContent = `${this.player.hp}/${this.player.maxHp}`;

        // Enemy Stats
        document.getElementById('enemyName').textContent = this.enemy.name;
        const enemyHpPercent = (this.enemy.hp / this.enemy.maxHp) * 100;
        document.getElementById('enemyBattleHp').style.width = enemyHpPercent + '%';
        document.getElementById('enemyBattleHpText').textContent = `${this.enemy.hp}/${this.enemy.maxHp}`;
    }

    showDialog(text, choices = []) {
        const dialogBox = document.getElementById('dialogBox');
        const dialogText = document.getElementById('dialogText');
        const dialogChoices = document.getElementById('dialogChoices');

        dialogText.textContent = text;
        dialogChoices.innerHTML = '';

        if (choices.length > 0) {
            choices.forEach(choice => {
                const btn = document.createElement('button');
                btn.className = 'choice-btn';
                btn.textContent = choice.text;
                btn.addEventListener('click', choice.action);
                dialogChoices.appendChild(btn);
            });
        }
    }

    handleCanvasClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // Simple NPC interaction zone
        if (x > 50 && x < 150 && y > 50 && y < 120) {
            this.showDialog('Welcome to my shop! Would you like to buy something?', [
                {
                    text: 'Buy',
                    action: () => this.showDialog('Potions: 50 gold each')
                },
                {
                    text: 'Leave',
                    action: () => this.showDialog('Goodbye!')
                }
            ]);
        }
    }

    updateUI() {
        // Header Info
        document.getElementById('playerLevel').textContent = `Level: ${this.player.level}`;
        document.getElementById('playerExp').textContent = `EXP: ${this.player.exp}/${this.player.expNeeded}`;
        document.getElementById('playerGold').textContent = `Gold: ${this.player.gold}`;

        // Character Stats
        const hpPercent = (this.player.hp / this.player.maxHp) * 100;
        const mpPercent = (this.player.mp / this.player.maxMp) * 100;

        document.getElementById('hpBar').style.width = hpPercent + '%';
        document.getElementById('hpText').textContent = `${this.player.hp}/${this.player.maxHp}`;
        document.getElementById('mpBar').style.width = mpPercent + '%';
        document.getElementById('mpText').textContent = `${this.player.mp}/${this.player.maxMp}`;

        document.getElementById('atkStat').textContent = this.player.atk;
        document.getElementById('defStat').textContent = this.player.def;
        document.getElementById('spdStat').textContent = this.player.spd;

        // Location
        document.getElementById('locationName').textContent = this.currentLocation.name;
        document.getElementById('locationDesc').textContent = this.currentLocation.description;

        // Inventory
        this.updateInventory();
    }

    updateInventory() {
        const inventoryList = document.getElementById('inventoryList');
        inventoryList.innerHTML = '';

        this.player.inventory.forEach((item, index) => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'inventory-item';
            itemDiv.textContent = `${item.icon}\n${item.name}`;
            itemDiv.title = item.name;
            inventoryList.appendChild(itemDiv);
        });

        // Add empty slots
        for (let i = this.player.inventory.length; i < 9; i++) {
            const emptyDiv = document.createElement('div');
            emptyDiv.className = 'inventory-item empty';
            emptyDiv.textContent = '?';
            inventoryList.appendChild(emptyDiv);
        }
    }

    drawWorld() {
        // Clear canvas
        this.ctx.fillStyle = 'linear-gradient(180deg, #2c3e50 0%, #34495e 100%)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw simple world
        this.drawTerrain();
        this.drawNPCs();
        this.drawPlayer();
    }

    drawTerrain() {
        // Draw grass
        this.ctx.fillStyle = '#27ae60';
        this.ctx.fillRect(0, 300, this.canvas.width, 200);

        // Draw sky
        this.ctx.fillStyle = '#3498db';
        this.ctx.fillRect(0, 0, this.canvas.width, 300);

        // Draw trees
        this.drawTree(150, 200);
        this.drawTree(600, 150);
        this.drawTree(700, 220);

        // Draw house (shop)
        this.ctx.fillStyle = '#8B4513';
        this.ctx.fillRect(50, 80, 100, 80);
        this.ctx.fillStyle = '#D2691E';
        this.ctx.beginPath();
        this.ctx.moveTo(50, 80);
        this.ctx.lineTo(150, 80);
        this.ctx.lineTo(100, 40);
        this.ctx.fill();

        // Door
        this.ctx.fillStyle = '#654321';
        this.ctx.fillRect(95, 120, 20, 40);
    }

    drawTree(x, y) {
        this.ctx.fillStyle = '#8B4513';
        this.ctx.fillRect(x - 5, y + 30, 10, 30);
        this.ctx.fillStyle = '#27ae60';
        this.ctx.beginPath();
        this.ctx.arc(x, y, 25, 0, Math.PI * 2);
        this.ctx.fill();
    }

    drawNPCs() {
        // Draw NPC at shop
        this.ctx.fillStyle = '#FFB6C1';
        this.ctx.beginPath();
        this.ctx.arc(100, 60, 12, 0, Math.PI * 2);
        this.ctx.fill();

        // Draw body
        this.ctx.fillStyle = '#FF6347';
        this.ctx.fillRect(92, 75, 16, 20);
    }

    drawPlayer() {
        // Draw player character
        this.ctx.fillStyle = '#FFB6C1';
        this.ctx.beginPath();
        this.ctx.arc(this.player.x, this.player.y, 15, 0, Math.PI * 2);
        this.ctx.fill();

        // Draw body
        this.ctx.fillStyle = '#4169E1';
        this.ctx.fillRect(this.player.x - 12, this.player.y + 10, 24, 25);

        // Draw sword
        this.ctx.strokeStyle = '#FFD700';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.moveTo(this.player.x + 15, this.player.y + 15);
        this.ctx.lineTo(this.player.x + 30, this.player.y);
        this.ctx.stroke();

        // Draw name
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 12px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(this.player.name, this.player.x, this.player.y - 25);
    }

    saveGame() {
        const gameData = {
            player: this.player,
            currentLocation: this.currentLocation,
            timestamp: new Date().toLocaleString()
        };

        localStorage.setItem('rpgGameData', JSON.stringify(gameData));
        this.showDialog(`✅ Game saved at ${gameData.timestamp}`);
    }

    loadGame() {
        const savedData = localStorage.getItem('rpgGameData');
        if (savedData) {
            const gameData = JSON.parse(savedData);
            this.player = gameData.player;
            this.currentLocation = gameData.currentLocation;
            this.updateUI();
            this.showDialog('✅ Game loaded successfully!');
        }
    }

    gameLoop() {
        this.gameState.gameTime++;

        if (!this.gameState.isInBattle) {
            this.drawWorld();
        }

        requestAnimationFrame(() => this.gameLoop());
    }
}

// Initialize game when page loads
window.addEventListener('DOMContentLoaded', () => {
    window.game = new RPGGame();
});