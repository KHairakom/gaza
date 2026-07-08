// Gaza Streets Board Game Logic Engine (game.js)

class GazaGame {
    constructor() {
        this.board = this.createBoardTiles();
        this.players = [];
        this.turnIndex = 0;
        this.dice = [1, 1];
        this.doublesCount = 0;
        this.hasRolled = false;
        this.gameStarted = false;
        this.log = [];
        this.undoStack = [];
        this.activeCard = null;
        
        // Modal states
        this.currentAuction = null; // { tileIndex, currentBid, highestBidderId, activeBidders: [] }
        this.currentTrade = null;   // { proposerId, targetId, offerCash, offerProperties: [], requestCash, requestProperties: [] }
        
        this.gameMode = 'single'; // 'single' | 'local' | 'online' (simulated)
        this.theme = 'dark';
        this.voiceEnabled = true;
        this.sfxEnabled = true;

        this.chanceCards = [
            { text: "احصل على منحة إعمار بمبلغ 500 شيكل", action: (p) => this.addMoney(p, 500, "منحة إعمار") },
            { text: "ادفع رسوم تطوير خدمات البلدية بقيمة 150 شيكل", action: (p) => this.deductMoney(p, 150, "رسوم بلدية") },
            { text: "تقدم 3 خانات للأمام", action: (p) => this.movePlayerSteps(p, 3) },
            { text: "ارجع خانتين للخلف لتجنب الحفر", action: (p) => this.movePlayerSteps(p, -2) },
            { text: "اربح جائزة التميز الثقافي بقيمة 200 شيكل", action: (p) => this.addMoney(p, 200, "جائزة التميز") },
            { text: "أعمال صيانة لممتلكاتك: ادفع 50 شيكل لكل بيت و150 لكل فندق", action: (p) => this.payMaintenance(p, 50, 150) },
            { text: "انتقل مباشرة إلى خانة البداية واجمع 2000 شيكل", action: (p) => this.teleportPlayer(p, 0, true) },
            { text: "مخالفة سرعة التوكن: اذهب مباشرة إلى موقف الطوارئ ولا تمر بالبداية", action: (p) => this.sendToJail(p) },
            { text: "مبروك! تم الإفراج عن شحنة تجارية خاصة بك، احصل على 300 شيكل", action: (p) => this.addMoney(p, 300, "شحنة تجارية") }
        ];

        this.communityCards = [
            { text: "جمعية خيرية فلسطينية تدعم مشروعك بمبلغ 400 شيكل", action: (p) => this.addMoney(p, 400, "دعم جمعية") },
            { text: "تبرع لصندوق التكافل الاجتماعي في غزة بقيمة 150 شيكل", action: (p) => this.deductMoney(p, 150, "تبرع مجتمعي") },
            { text: "تمويل ودعم للمشاريع الصغيرة: احصل على 300 شيكل لتوسيع عملك", action: (p) => this.addMoney(p, 300, "تمويل مشروع") },
            { text: "دفع فاتورة شركة الكهرباء في غزة: ادفع 120 شيكل", action: (p) => this.deductMoney(p, 120, "فاتورة كهرباء") },
            { text: "دفع فاتورة مصلحة مياه بلديات الساحل: ادفع 80 شيكل", action: (p) => this.deductMoney(p, 80, "فاتورة مياه") },
            { text: "إنه يوم ميلادك! خذ 50 شيكل كهدية من كل لاعب آخر", action: (p) => this.collectFromEveryone(p, 50) }
        ];
    }

    createBoardTiles() {
        return [
            /* 0 */ { name: "البداية", type: "start", price: 0, rent: 0, description: "احصل على 2000 شيكل عند المرور" },
            /* 1 */ { name: "شارع النفق", type: "property", group: "brown", price: 60, rent: [2, 10, 30, 90, 160, 250], houseCost: 50, owner: null, houses: 0, mortgaged: false },
            /* 2 */ { name: "صندوق المجتمع", type: "community" },
            /* 3 */ { name: "شارع الكتيبة", type: "property", group: "brown", price: 60, rent: [4, 20, 60, 180, 320, 450], houseCost: 50, owner: null, houses: 0, mortgaged: false },
            /* 4 */ { name: "ضريبة تنمية المدينة", type: "tax", price: 200, description: "ادفع 200 شيكل" },
            /* 5 */ { name: "معبر رفح", type: "station", price: 200, owner: null, mortgaged: false },
            /* 6 */ { name: "شارع الميناء", type: "property", group: "lightblue", price: 100, rent: [6, 30, 90, 270, 400, 550], houseCost: 50, owner: null, houses: 0, mortgaged: false },
            /* 7 */ { name: "بطاقات الفرصة", type: "chance" },
            /* 8 */ { name: "شارع أبو حصيرة", type: "property", group: "lightblue", price: 100, rent: [6, 30, 90, 270, 400, 550], houseCost: 50, owner: null, houses: 0, mortgaged: false },
            /* 9 */ { name: "شارع جمال عبد الناصر", type: "property", group: "lightblue", price: 120, rent: [8, 40, 100, 300, 450, 600], houseCost: 50, owner: null, houses: 0, mortgaged: false },
            /* 10 */ { name: "زيارة عادية / الطوارئ", type: "jail-visit", description: "زيارة عادية بدون غرامات" },
            /* 11 */ { name: "شارع الثلاثيني", type: "property", group: "pink", price: 140, rent: [10, 50, 150, 450, 625, 750], houseCost: 100, owner: null, houses: 0, mortgaged: false },
            /* 12 */ { name: "شركة الكهرباء", type: "utility", price: 150, owner: null, mortgaged: false },
            /* 13 */ { name: "شارع اللبابيدي", type: "property", group: "pink", price: 140, rent: [10, 50, 150, 450, 625, 750], houseCost: 100, owner: null, houses: 0, mortgaged: false },
            /* 14 */ { name: "شارع أحمد عبد العزيز", type: "property", group: "pink", price: 160, rent: [12, 60, 180, 500, 700, 900], houseCost: 100, owner: null, houses: 0, mortgaged: false },
            /* 15 */ { name: "ميناء غزة", type: "station", price: 200, owner: null, mortgaged: false },
            /* 16 */ { name: "شارع الصناعة", type: "property", group: "orange", price: 180, rent: [14, 70, 200, 550, 750, 950], houseCost: 100, owner: null, houses: 0, mortgaged: false },
            /* 17 */ { name: "صندوق المجتمع", type: "community" },
            /* 18 */ { name: "شارع الجلاء الغربي", type: "property", group: "orange", price: 180, rent: [14, 70, 200, 550, 750, 950], houseCost: 100, owner: null, houses: 0, mortgaged: false },
            /* 19 */ { name: "شارع الجندي المجهول", type: "property", group: "orange", price: 200, rent: [16, 80, 220, 600, 800, 1000], houseCost: 100, owner: null, houses: 0, mortgaged: false },
            /* 20 */ { name: "العودة للحياة", type: "free-parking", description: "استراحة مؤقتة بدون أحداث" },
            /* 21 */ { name: "شارع الكرامة", type: "property", group: "red", price: 220, rent: [18, 90, 250, 700, 875, 1050], houseCost: 150, owner: null, houses: 0, mortgaged: false },
            /* 22 */ { name: "بطاقات الفرصة", type: "chance" },
            /* 23 */ { name: "شارع الشهداء", type: "property", group: "red", price: 220, rent: [18, 90, 250, 700, 875, 1050], houseCost: 150, owner: null, houses: 0, mortgaged: false },
            /* 24 */ { name: "شارع الثورة", type: "property", group: "red", price: 240, rent: [20, 100, 300, 750, 925, 1100], houseCost: 150, owner: null, houses: 0, mortgaged: false },
            /* 25 */ { name: "معبر بيت حانون", type: "station", price: 200, owner: null, mortgaged: false },
            /* 26 */ { name: "شارع الجلاء", type: "property", group: "yellow", price: 260, rent: [22, 110, 330, 800, 975, 1150], houseCost: 150, owner: null, houses: 0, mortgaged: false },
            /* 27 */ { name: "شارع النصر", type: "property", group: "yellow", price: 260, rent: [22, 110, 330, 800, 975, 1150], houseCost: 150, owner: null, houses: 0, mortgaged: false },
            /* 28 */ { name: "مصلحة المياه", type: "utility", price: 150, owner: null, mortgaged: false },
            /* 29 */ { name: "شارع الصفطاوي", type: "property", group: "yellow", price: 280, rent: [24, 120, 360, 850, 1025, 1200], houseCost: 150, owner: null, houses: 0, mortgaged: false },
            /* 30 */ { name: "موقف الطوارئ", type: "go-to-jail", description: "اذهب إلى موقف الطوارئ مباشرة" },
            /* 31 */ { name: "شارع صلاح الدين", type: "property", group: "green", price: 300, rent: [26, 130, 390, 900, 1100, 1275], houseCost: 200, owner: null, houses: 0, mortgaged: false },
            /* 32 */ { name: "شارع الوحدة", type: "property", group: "green", price: 300, rent: [26, 130, 390, 900, 1100, 1275], houseCost: 200, owner: null, houses: 0, mortgaged: false },
            /* 33 */ { name: "صندوق المجتمع", type: "community" },
            /* 34 */ { name: "شارع الرشيد", type: "property", group: "green", price: 320, rent: [28, 150, 450, 1000, 1200, 1400], houseCost: 200, owner: null, houses: 0, mortgaged: false },
            /* 35 */ { name: "ميناء الصيادين", type: "station", price: 200, owner: null, mortgaged: false },
            /* 36 */ { name: "بطاقات الفرصة", type: "chance" },
            /* 37 */ { name: "شارع البحر", type: "property", group: "darkblue", price: 350, rent: [35, 175, 500, 1100, 1300, 1500], houseCost: 200, owner: null, houses: 0, mortgaged: false },
            /* 38 */ { name: "ضريبة خدمات البلدية", type: "tax", price: 100, description: "ادفع 100 شيكل" },
            /* 39 */ { name: "شارع عمر المختار", type: "property", group: "darkblue", price: 400, rent: [50, 200, 600, 1400, 1700, 2000], houseCost: 200, owner: null, houses: 0, mortgaged: false }
        ];
    }

    updateUI() {
        if (typeof window !== 'undefined' && typeof window.updateGameplayUI === 'function') {
            window.updateGameplayUI();
        }
    }

    // Initialize Game Players
    setupPlayers(configList) {
        this.players = configList.map((p, idx) => ({
            id: idx,
            name: p.name || `لاعب ${idx + 1}`,
            token: p.token || "🕊️",
            isAI: p.isAI || false,
            aiDifficulty: p.aiDifficulty || 'medium',
            money: 2000,
            position: 0,
            inJail: false,
            jailTurns: 0,
            isBankrupt: false,
            color: p.color || '#d4af37'
        }));
        this.turnIndex = 0;
        this.log = [];
        this.undoStack = [];
        this.hasRolled = false;
        this.gameStarted = true;
        this.addLog("بدأت اللعبة! نتمنى التوفيق للجميع في شوارع غزة.", "system");
        this.announceVoice("بدأت لعبة شوارع غزة! بالتوفيق للجميع.");
        this.saveState();
    }

    // Save Game State
    saveState() {
        const state = {
            players: JSON.parse(JSON.stringify(this.players)),
            turnIndex: this.turnIndex,
            dice: [...this.dice],
            doublesCount: this.doublesCount,
            hasRolled: this.hasRolled,
            gameStarted: this.gameStarted,
            log: [...this.log],
            board: this.board.map(tile => ({
                owner: tile.owner,
                houses: tile.houses,
                mortgaged: tile.mortgaged
            }))
        };
        // Add to undo stack (max 5 states for security)
        this.undoStack.push(JSON.parse(JSON.stringify(state)));
        if (this.undoStack.length > 5) {
            this.undoStack.shift();
        }
        
        // Save to LocalStorage
        try {
            localStorage.setItem('gaza_streets_save', JSON.stringify(state));
        } catch (e) {
            console.error("Could not write save file", e);
        }
        this.updateUI();
    }

    // Load Game State
    loadSavedGame() {
        try {
            const data = localStorage.getItem('gaza_streets_save');
            if (!data) return false;
            const state = JSON.parse(data);
            
            this.players = state.players;
            this.turnIndex = state.turnIndex;
            this.dice = state.dice;
            this.doublesCount = state.doublesCount;
            this.hasRolled = state.hasRolled;
            this.gameStarted = state.gameStarted;
            this.log = state.log;
            
            state.board.forEach((tData, idx) => {
                this.board[idx].owner = tData.owner;
                this.board[idx].houses = tData.houses;
                this.board[idx].mortgaged = tData.mortgaged;
            });
            this.undoStack = [JSON.parse(JSON.stringify(state))];
            
            this.addLog("تم تحميل اللعبة بنجاح من الذاكرة المحلية.", "system");
            this.announceVoice("تم استعادة اللعبة المحفوظة.");
            this.updateUI();
            return true;
        } catch (e) {
            console.error("Error loading save file", e);
            return false;
        }
    }

    // Undo last move
    undoLastMove() {
        if (this.undoStack.length < 2) {
            this.addLog("لا يوجد حركات كافية للتراجع عنها!", "system");
            return false;
        }
        this.undoStack.pop();
        const prevState = this.undoStack[this.undoStack.length - 1];
        
        this.players = JSON.parse(JSON.stringify(prevState.players));
        this.turnIndex = prevState.turnIndex;
        this.dice = prevState.dice;
        this.doublesCount = prevState.doublesCount;
        this.hasRolled = prevState.hasRolled;
        this.gameStarted = prevState.gameStarted;
        this.log = prevState.log;
        
        prevState.board.forEach((tData, idx) => {
            this.board[idx].owner = tData.owner;
            this.board[idx].houses = tData.houses;
            this.board[idx].mortgaged = tData.mortgaged;
        });

        this.addLog("تم التراجع عن الخطوة الأخيرة.", "system");
        this.announceVoice("تم التراجع خطوة للخلف.");
        this.updateUI();
        return true;
    }

    getCurrentPlayer() {
        return this.players[this.turnIndex];
    }

    addMoney(player, amount, reason = "") {
        player.money += amount;
        this.addLog(`حصل اللاعب ${player.name} على ${amount} شيكل (${reason})`, "system");
        this.updateUI();
    }

    deductMoney(player, amount, reason = "") {
        player.money -= amount;
        this.addLog(`دفع اللاعب ${player.name} مبلغ ${amount} شيكل (${reason})`, "danger");
        if (player.money < 0) {
            this.addLog(`اللاعب ${player.name} لديه عجز مالي! يجب عليه رهن ممتلكات أو البيع لتسديد ديونه.`, "danger");
        }
        this.updateUI();
    }

    collectFromEveryone(player, amount) {
        let total = 0;
        this.players.forEach(other => {
            if (other.id !== player.id && !other.isBankrupt) {
                const actualPaid = Math.min(other.money, amount);
                other.money -= actualPaid;
                total += actualPaid;
                this.addLog(`دفع اللاعب ${other.name} مبلغ ${actualPaid} شيكل إلى ${player.name}`, "system");
            }
        });
        player.money += total;
        this.updateUI();
    }

    payMaintenance(player, houseRate, hotelRate) {
        let totalCost = 0;
        this.board.forEach(tile => {
            if (tile.owner === player.id) {
                if (tile.houses === 5) {
                    totalCost += hotelRate;
                } else if (tile.houses > 0) {
                    totalCost += tile.houses * houseRate;
                }
            }
        });
        if (totalCost > 0) {
            this.deductMoney(player, totalCost, "صيانة ممتلكات");
        } else {
            this.addLog("لا توجد ممتلكات مبنية لدى اللاعب ليتم صيانتها.", "system");
        }
    }

    rollDice() {
        if (this.hasRolled) return null;
        this.saveState();

        const p = this.getCurrentPlayer();
        const d1 = Math.floor(Math.random() * 6) + 1;
        const d2 = Math.floor(Math.random() * 6) + 1;
        this.dice = [d1, d2];
        
        const sum = d1 + d2;
        const isDouble = d1 === d2;
        
        this.addLog(`دحرج اللاعب ${p.name} النرد وحصل على: ${d1} + ${d2} = (${sum})`, "player-move");
        this.announceVoice(`حصل اللاعب ${p.name} على الرقم ${sum}`);

        if (p.inJail) {
            if (isDouble) {
                p.inJail = false;
                p.jailTurns = 0;
                this.addLog(`مبروك! خرج اللاعب ${p.name} من موقف الطوارئ برمية مزدوجة.`, "system");
                this.announceVoice("تم الخروج من موقف الطوارئ.");
                this.hasRolled = true;
                return { d1, d2, oldPos: 10, targetPos: (10 + sum) % 40, escapedJail: true };
            } else {
                p.jailTurns++;
                this.hasRolled = true;
                if (p.jailTurns >= 3) {
                    p.inJail = false;
                    p.jailTurns = 0;
                    this.deductMoney(p, 50, "غرامة خروج إجباري من الطوارئ");
                    this.addLog(`دفع اللاعب ${p.name} 50 شيكل وخرج من الطوارئ بعد مضي 3 جولات.`, "system");
                    return { d1, d2, oldPos: 10, targetPos: (10 + sum) % 40, escapedJail: true };
                } else {
                    this.addLog(`فشل اللاعب ${p.name} في الخروج من الطوارئ. تبقى له ${3 - p.jailTurns} محاولات.`, "system");
                    this.saveState();
                    return { d1, d2, inJail: true };
                }
            }
        }

        if (isDouble) {
            this.doublesCount++;
            if (this.doublesCount === 3) {
                this.addLog(`اللاعب ${p.name} رمى ثلاث رميات مزدوجة متتالية! يتم نقله فوراً لموقف الطوارئ.`, "danger");
                this.sendToJail(p);
                this.hasRolled = true;
                return { d1, d2, jailed: true };
            }
        } else {
            this.doublesCount = 0;
        }

        const oldPos = p.position;
        const targetPos = (oldPos + sum) % 40;
        this.hasRolled = true;

        if (isDouble) {
            this.hasRolled = false; // Allow another roll
            this.addLog(`رمية مزدوجة! يحصل اللاعب ${p.name} على رمية إضافية بعد إنهاء حركته.`, "system");
        }

        return { d1, d2, oldPos, targetPos, double: isDouble };
    }

    resolveLanding(player, targetPos, passedStart) {
        player.position = targetPos;
        const tile = this.board[targetPos];
        this.addLog(`هبط اللاعب ${player.name} على [${tile.name}]`, "player-move");
        
        if (passedStart) {
            this.addMoney(player, 2000, "مرور بخانة البداية");
            if (window.gazaSounds) window.gazaSounds.playCashRegister();
        }

        this.handleTileLanding(player, tile);
        this.saveState();
    }

    movePlayerSteps(player, steps) {
        const oldPos = player.position;
        let newPos = (oldPos + steps) % 40;
        if (newPos < 0) newPos += 40;
        
        const passedStart = (steps > 0 && newPos < oldPos);
        this.resolveLanding(player, newPos, passedStart);
    }

    teleportPlayer(player, targetPosition, passStartBonus = false) {
        const oldPos = player.position;
        const passedStart = (passStartBonus && targetPosition < oldPos);
        this.resolveLanding(player, targetPosition, passedStart);
    }

    sendToJail(player) {
        player.position = 10;
        player.inJail = true;
        player.jailTurns = 0;
        this.doublesCount = 0;
        this.hasRolled = true; // Ends turn immediately
        this.addLog(`تم وضع اللاعب ${player.name} في موقف الطوارئ.`, "danger");
        this.announceVoice("موقف الطوارئ.");
        if (window.gazaSounds) window.gazaSounds.playJail();
        this.saveState();
    }

    handleTileLanding(player, tile) {
        if (tile.type === "property" || tile.type === "station" || tile.type === "utility") {
            if (tile.owner === null) {
                this.addLog(`العقار [${tile.name}] متاح للشراء بقيمة ${tile.price} شيكل.`, "system");
                if (player.isAI) {
                    setTimeout(() => this.aiHandlePropertyLanding(player, tile), 1000);
                }
            } else if (tile.owner === player.id) {
                this.addLog(`هذا العقار ملكك!`, "system");
            } else {
                const ownerPlayer = this.players[tile.owner];
                if (ownerPlayer.isBankrupt) return;
                
                if (tile.mortgaged) {
                    this.addLog(`العقار [${tile.name}] مرهون حالياً. لا يتم دفع إيجار.`, "system");
                    return;
                }

                const rentAmount = this.calculateRent(tile);
                this.addLog(`هذا العقار مملوك للاعب ${ownerPlayer.name}. الإيجار المطلوب: ${rentAmount} شيكل.`, "danger");
                this.announceVoice(`إيجار بقيمة ${rentAmount} شيكل للاعب ${ownerPlayer.name}`);
                
                this.deductMoney(player, rentAmount, `إيجار [${tile.name}]`);
                this.addMoney(ownerPlayer, rentAmount, `إيجار من ${player.name}`);
                
                if (window.gazaSounds) window.gazaSounds.playCashRegister();

                if (player.money < 0 && player.isAI) {
                    setTimeout(() => this.aiResolveDebt(player, ownerPlayer), 1000);
                }
            }
        } else if (tile.type === "tax") {
            this.deductMoney(player, tile.price, tile.name);
            if (player.money < 0 && player.isAI) {
                setTimeout(() => this.aiResolveDebt(player, null), 1000);
            }
        } else if (tile.type === "go-to-jail") {
            this.sendToJail(player);
        } else if (tile.type === "chance") {
            this.drawCard(player, "chance");
        } else if (tile.type === "community") {
            this.drawCard(player, "community");
        }
    }

    buyProperty(player, tile) {
        if (tile.owner !== null) return false;
        if (player.money < tile.price) {
            this.addLog(`لا يملك اللاعب ${player.name} المال الكافي لشراء [${tile.name}]!`, "system");
            return false;
        }

        player.money -= tile.price;
        tile.owner = player.id;
        this.addLog(`اشترى اللاعب ${player.name} العقار [${tile.name}] بقيمة ${tile.price} شيكل.`, "buy");
        this.announceVoice(`مبروك شراء ${tile.name}`);
        if (window.gazaSounds) window.gazaSounds.playCashRegister();
        
        this.saveState();
        return true;
    }

    calculateRent(tile) {
        if (tile.type === "property") {
            const hasMonopoly = this.checkColorMonopoly(tile.owner, tile.group);
            if (tile.houses === 0) {
                return hasMonopoly ? tile.rent[0] * 2 : tile.rent[0];
            } else {
                return tile.rent[tile.houses];
            }
        } else if (tile.type === "station") {
            const stationsCount = this.board.filter(t => t.type === "station" && t.owner === tile.owner).length;
            return 25 * Math.pow(2, stationsCount - 1);
        } else if (tile.type === "utility") {
            const utilitiesCount = this.board.filter(t => t.type === "utility" && t.owner === tile.owner).length;
            const rollSum = this.dice[0] + this.dice[1];
            const multiplier = (utilitiesCount === 2) ? 10 : 4;
            return rollSum * multiplier;
        }
        return 0;
    }

    checkColorMonopoly(ownerId, colorGroup) {
        if (ownerId === null || !colorGroup) return false;
        const groupTiles = this.board.filter(t => t.group === colorGroup);
        return groupTiles.every(t => t.owner === ownerId);
    }

    drawCard(player, deckType) {
        const deck = deckType === "chance" ? this.chanceCards : this.communityCards;
        const randomIndex = Math.floor(Math.random() * deck.length);
        const card = deck[randomIndex];
        
        this.activeCard = {
            type: deckType,
            text: card.text,
            action: card.action,
            player: player
        };

        this.addLog(`سحب اللاعب ${player.name} بطاقة ${deckType === "chance" ? 'فرصة' : 'مجتمع'}: "${card.text}"`, "card");
        this.announceVoice(card.text);
        if (window.gazaSounds) window.gazaSounds.playCardFlip();
        this.updateUI();
    }

    resolveActiveCard() {
        if (!this.activeCard) return;
        const { action, player } = this.activeCard;
        this.activeCard = null;
        action(player);
        this.saveState();
    }

    endTurn() {
        if (!this.hasRolled) return;
        
        const currentPlayer = this.getCurrentPlayer();
        if (currentPlayer.isAI && !currentPlayer.isBankrupt) {
            this.aiHandleUpgrades(currentPlayer);
        }

        let nextIndex = this.turnIndex;
        let loopSafety = 0;
        do {
            nextIndex = (nextIndex + 1) % this.players.length;
            loopSafety++;
        } while (this.players[nextIndex].isBankrupt && loopSafety < 10);

        this.turnIndex = nextIndex;
        this.hasRolled = false;
        this.doublesCount = 0;
        this.saveState();

        const newPlayer = this.getCurrentPlayer();
        this.addLog(`دور اللاعب: ${newPlayer.name}`, "system");
        this.announceVoice(`دور اللاعب ${newPlayer.name}`);
    }

    mortgageTile(player, tile) {
        if (tile.owner !== player.id || tile.mortgaged) return false;
        if (tile.houses > 0) {
            this.addLog(`يجب بيع جميع المنازل في [${tile.name}] قبل رهن العقار.`, "system");
            return false;
        }

        const mortgageVal = Math.floor(tile.price / 2);
        tile.mortgaged = true;
        player.money += mortgageVal;
        this.addLog(`رهن اللاعب ${player.name} العقار [${tile.name}] وحصل على ${mortgageVal} شيكل.`, "system");
        this.saveState();
        return true;
    }

    unmortgageTile(player, tile) {
        if (tile.owner !== player.id || !tile.mortgaged) return false;
        const unmortgageVal = Math.floor((tile.price / 2) * 1.1);
        if (player.money < unmortgageVal) {
            this.addLog(`لا يملك اللاعب ${player.name} المال الكافي لفك رهن [${tile.name}]! يحتاج ${unmortgageVal} شيكل.`, "system");
            return false;
        }

        player.money -= unmortgageVal;
        tile.mortgaged = false;
        this.addLog(`فك اللاعب ${player.name} رهن العقار [${tile.name}] مقابل دفع ${unmortgageVal} شيكل.`, "system");
        this.saveState();
        return true;
    }

    buildHouse(player, tile) {
        if (tile.owner !== player.id || tile.mortgaged || tile.type !== "property") return false;
        
        if (!this.checkColorMonopoly(player.id, tile.group)) {
            this.addLog(`يجب أن تمتلك جميع عقارات المجموعة اللونية لتتمكن من البناء!`, "system");
            return false;
        }

        const groupTiles = this.board.filter(t => t.group === tile.group);
        const minHouses = Math.min(...groupTiles.map(t => t.houses));
        if (tile.houses > minHouses) {
            this.addLog(`يجب البناء بالتساوي! ابنِ منازل على العقارات الأخرى أولاً.`, "system");
            return false;
        }

        if (tile.houses >= 5) {
            this.addLog(`عذراً، لقد بنيت فندقاً بالفعل في [${tile.name}] ولا يمكن إضافة المزيد!`, "system");
            return false;
        }

        if (player.money < tile.houseCost) {
            this.addLog(`لا يملك اللاعب ${player.name} تكلفة البناء البالغة ${tile.houseCost} شيكل.`, "system");
            return false;
        }

        player.money -= tile.houseCost;
        tile.houses += 1;
        
        const buildType = tile.houses === 5 ? "فندق" : "منزل";
        this.addLog(`بنى اللاعب ${player.name} [${buildType}] في [${tile.name}] مقابل ${tile.houseCost} شيكل.`, "buy");
        if (window.gazaSounds) window.gazaSounds.playUpgrade();
        this.saveState();
        return true;
    }

    sellHouse(player, tile) {
        if (tile.owner !== player.id || tile.houses === 0) return false;

        const groupTiles = this.board.filter(t => t.group === tile.group);
        const maxHouses = Math.max(...groupTiles.map(t => t.houses));
        if (tile.houses < maxHouses) {
            this.addLog(`يجب البيع بالتساوي! بع بيوتاً من العقارات الأعلى أولاً.`, "system");
            return false;
        }

        const sellVal = Math.floor(tile.houseCost / 2);
        tile.houses -= 1;
        player.money += sellVal;

        const buildType = tile.houses === 4 ? "فندق" : "منزل";
        this.addLog(`باع اللاعب ${player.name} [${buildType}] من [${tile.name}] واسترد ${sellVal} شيكل.`, "system");
        this.saveState();
        return true;
    }

    startAuction(tileIndex) {
        const tile = this.board[tileIndex];
        const activeBidders = this.players.filter(p => !p.isBankrupt).map(p => p.id);
        
        this.currentAuction = {
            tileIndex: tileIndex,
            currentBid: 10,
            highestBidderId: null,
            activeBidders: activeBidders,
            turnIndex: 0
        };

        this.addLog(`بدأ المزاد العلني على عقار [${tile.name}]! السعر الابتدائي: 10 شيكل.`, "system");
        this.announceVoice(`مزاد على عقار ${tile.name}`);
        this.updateUI();
        
        this.checkAuctionTurn();
    }

    placeBid(playerId, bidAmount) {
        if (!this.currentAuction) return;
        const bidder = this.players[playerId];
        
        if (bidAmount <= this.currentAuction.currentBid) {
            this.addLog(`يجب أن تكون المزايدة أعلى من السعر الحالي (${this.currentAuction.currentBid}) شيكل.`, "system");
            return;
        }

        if (bidder.money < bidAmount) {
            this.addLog(`لا يملك اللاعب ${bidder.name} الميزانية الكافية للمزايدة بـ ${bidAmount} شيكل.`, "system");
            return;
        }

        this.currentAuction.currentBid = bidAmount;
        this.currentAuction.highestBidderId = playerId;
        this.addLog(`زايد اللاعب ${bidder.name} بسعر ${bidAmount} شيكل.`, "system");
        this.updateUI();

        this.advanceAuctionTurn();
    }

    foldBidder(playerId) {
        if (!this.currentAuction) return;
        const p = this.players[playerId];
        this.currentAuction.activeBidders = this.currentAuction.activeBidders.filter(id => id !== playerId);
        this.addLog(`انسحب اللاعب ${p.name} من المزاد.`, "system");
        this.updateUI();

        if (this.currentAuction.turnIndex >= this.currentAuction.activeBidders.length) {
            this.currentAuction.turnIndex = 0;
        }

        this.checkAuctionEnd();
    }

    advanceAuctionTurn() {
        if (!this.currentAuction) return;
        const len = this.currentAuction.activeBidders.length;
        if (len <= 1) {
            this.checkAuctionEnd();
            return;
        }
        this.currentAuction.turnIndex = (this.currentAuction.turnIndex + 1) % len;
        this.checkAuctionTurn();
    }

    checkAuctionTurn() {
        if (!this.currentAuction) return;
        const len = this.currentAuction.activeBidders.length;
        if (len === 0) {
            this.closeAuction(null);
            return;
        }
        if (len === 1 && this.currentAuction.highestBidderId !== null) {
            this.closeAuction(this.currentAuction.highestBidderId);
            return;
        }

        const activeId = this.currentAuction.activeBidders[this.currentAuction.turnIndex];
        const activePlayer = this.players[activeId];
        
        if (activePlayer.isAI) {
            setTimeout(() => this.aiEvaluateAuctionBid(activePlayer), 1000);
        }
    }

    checkAuctionEnd() {
        if (!this.currentAuction) return;
        const len = this.currentAuction.activeBidders.length;
        if (len === 0) {
            this.closeAuction(null);
        } else if (len === 1 && this.currentAuction.highestBidderId !== null) {
            this.closeAuction(this.currentAuction.highestBidderId);
        } else {
            this.checkAuctionTurn();
        }
    }

    closeAuction(winnerId) {
        if (!this.currentAuction) return;
        const tile = this.board[this.currentAuction.tileIndex];
        
        if (winnerId !== null) {
            const winner = this.players[winnerId];
            const cost = this.currentAuction.currentBid;
            winner.money -= cost;
            tile.owner = winnerId;
            this.addLog(`مبروك! فاز اللاعب ${winner.name} بالمزاد واشترى [${tile.name}] بقيمة ${cost} شيكل.`, "buy");
            this.announceVoice(`فاز ${winner.name} بالمزاد`);
            if (window.gazaSounds) window.gazaSounds.playCashRegister();
        } else {
            this.addLog(`انتهى المزاد على [${tile.name}] بدون مشترٍ.`, "system");
        }

        this.currentAuction = null;
        this.saveState();
    }

    proposeTrade(proposerId, targetId, offerCash, offerProperties, requestCash, requestProperties) {
        this.currentTrade = {
            proposerId,
            targetId,
            offerCash,
            offerProperties,
            requestCash,
            requestProperties
        };

        const proposer = this.players[proposerId];
        const target = this.players[targetId];
        this.addLog(`عرض اللاعب ${proposer.name} صفقة تبادل على اللاعب ${target.name}.`, "system");
        this.updateUI();
        
        if (target.isAI) {
            setTimeout(() => this.aiEvaluateTradeOffer(), 1200);
        }
    }

    acceptTrade() {
        if (!this.currentTrade) return;
        const t = this.currentTrade;
        const proposer = this.players[t.proposerId];
        const target = this.players[t.targetId];

        if (proposer.money < t.offerCash || target.money < t.requestCash) {
            this.addLog("فشلت الصفقة! الميزانية النقدية غير كافية لدى أحد اللاعبين.", "system");
            this.currentTrade = null;
            this.updateUI();
            return;
        }

        proposer.money = proposer.money - t.offerCash + t.requestCash;
        target.money = target.money - t.requestCash + t.offerCash;

        t.offerProperties.forEach(tileIndex => {
            const tile = this.board[tileIndex];
            if (tile.owner === proposer.id) {
                tile.owner = target.id;
            }
        });

        t.requestProperties.forEach(tileIndex => {
            const tile = this.board[tileIndex];
            if (tile.owner === target.id) {
                tile.owner = proposer.id;
            }
        });

        this.addLog(`تمت الصفقة بنجاح بين ${proposer.name} و ${target.name}!`, "buy");
        this.announceVoice("تمت الصفقة بنجاح.");
        if (window.gazaSounds) window.gazaSounds.playCashRegister();
        this.currentTrade = null;
        this.saveState();
    }

    rejectTrade() {
        if (!this.currentTrade) return;
        const target = this.players[this.currentTrade.targetId];
        this.addLog(`رفض اللاعب ${target.name} صفقة التبادل المقترحة.`, "system");
        this.currentTrade = null;
        this.updateUI();
    }

    declareBankruptcy(playerId) {
        const player = this.players[playerId];
        player.isBankrupt = true;
        player.money = 0;
        
        this.addLog(`أعلن اللاعب ${player.name} إفلاسه وخرج من اللعبة!`, "danger");
        this.announceVoice(`إفلاس اللاعب ${player.name}`);
        if (window.gazaSounds) window.gazaSounds.playBankruptcy();

        this.board.forEach(tile => {
            if (tile.owner === playerId) {
                tile.owner = null;
                tile.houses = 0;
                tile.mortgaged = false;
            }
        });

        this.checkWinner();
        this.saveState();
    }

    checkWinner() {
        const activePlayers = this.players.filter(p => !p.isBankrupt);
        if (activePlayers.length === 1 && this.gameStarted) {
            const winner = activePlayers[0];
            this.addLog(`مبروك! الفائز ببطولة شوارع غزة هو اللاعب ${winner.name}!`, "system");
            this.announceVoice(`الفائز هو اللاعب ${winner.name}! مبروك!`);
            if (window.gazaSounds) window.gazaSounds.playVictory();
            return winner;
        }
        return null;
    }

    calculateNetWorth(player) {
        let netWorth = player.money;
        this.board.forEach(tile => {
            if (tile.owner === player.id) {
                if (tile.mortgaged) {
                    netWorth += Math.floor(tile.price / 2);
                } else {
                    netWorth += tile.price;
                    if (tile.houses > 0) {
                        netWorth += tile.houses * tile.houseCost;
                    }
                }
            }
        });
        return netWorth;
    }

    addLog(text, type = "system") {
        this.log.push({ text, type, time: new Date().toLocaleTimeString('ar-EG') });
        if (this.log.length > 50) this.log.shift();
        this.updateUI();
    }

    announceVoice(text) {
        if (this.voiceEnabled && window.gazaSounds) {
            window.gazaSounds.speak(text);
        }
    }

    /* AI BRAIN MODULE */
    aiJailDecision(aiPlayer) {
        const escapeCost = 50;
        const diff = aiPlayer.aiDifficulty;
        let shouldPay = false;

        if (diff === 'easy' && aiPlayer.money > 600) shouldPay = true;
        else if (diff === 'medium' && aiPlayer.money > 400) shouldPay = true;
        else if (diff === 'hard' && aiPlayer.money > 250) shouldPay = true;

        if (shouldPay) {
            this.deductMoney(aiPlayer, escapeCost, "دفع كفالة الخروج من موقف الطوارئ");
            aiPlayer.inJail = false;
            aiPlayer.jailTurns = 0;
            this.addLog(`دفع الذكاء الاصطناعي ${aiPlayer.name} كفالة 50 شيكل وخرج من الطوارئ.`, "system");
        } else {
            this.addLog(`فضل الذكاء الاصطناعي ${aiPlayer.name} البقاء في الطوارئ ودحرجة النرد.`, "system");
        }
    }

    aiHandlePropertyLanding(aiPlayer, tile) {
        const diff = aiPlayer.aiDifficulty;
        let purchaseThreshold = 200;
        
        if (diff === 'medium') purchaseThreshold = 150;
        else if (diff === 'hard') purchaseThreshold = 50;

        let importantTile = false;
        if (diff === 'hard') {
            const groupTiles = this.board.filter(t => t.group === tile.group);
            const opponentOwnsSome = groupTiles.some(t => t.owner !== null && t.owner !== aiPlayer.id);
            const aiOwnsSome = groupTiles.some(t => t.owner === aiPlayer.id);
            if (opponentOwnsSome || aiOwnsSome) {
                importantTile = true;
            }
        }

        const safetyBuffer = importantTile ? 20 : purchaseThreshold;

        if (aiPlayer.money - tile.price >= safetyBuffer) {
            this.buyProperty(aiPlayer, tile);
        } else {
            this.addLog(`قرر الذكاء الاصطناعي ${aiPlayer.name} عدم شراء [${tile.name}] لتوفير السيولة المادية.`, "system");
            this.startAuction(this.board.indexOf(tile));
        }
    }

    aiEvaluateAuctionBid(aiPlayer) {
        if (!this.currentAuction) return;
        const tile = this.board[this.currentAuction.tileIndex];
        const diff = aiPlayer.aiDifficulty;
        const currentPrice = this.currentAuction.currentBid;

        let maxBid = tile.price * 0.8;
        if (diff === 'medium') maxBid = tile.price * 1.0;
        else if (diff === 'hard') {
            const hasMonopolyPotential = this.checkMonopolyPotential(aiPlayer.id, tile.group);
            maxBid = hasMonopolyPotential ? tile.price * 1.4 : tile.price * 0.95;
        }

        maxBid += (Math.random() * 20 - 10);

        if (currentPrice + 10 <= maxBid && aiPlayer.money >= currentPrice + 10) {
            const nextBid = currentPrice + Math.min(10 + Math.floor(Math.random() * 3) * 10, Math.floor(maxBid - currentPrice));
            this.placeBid(aiPlayer.id, nextBid);
        } else {
            this.foldBidder(aiPlayer.id);
        }
    }

    checkMonopolyPotential(playerId, colorGroup) {
        if (!colorGroup) return false;
        const groupTiles = this.board.filter(t => t.group === colorGroup);
        const ownedByMe = groupTiles.filter(t => t.owner === playerId).length;
        const unowned = groupTiles.filter(t => t.owner === null).length;
        return (ownedByMe + unowned === groupTiles.length);
    }

    aiEvaluateTradeOffer() {
        if (!this.currentTrade) return;
        const t = this.currentTrade;
        const aiPlayer = this.players[t.targetId];
        const diff = aiPlayer.aiDifficulty;

        let givingValue = t.requestCash;
        t.requestProperties.forEach(idx => {
            const tile = this.board[idx];
            givingValue += tile.price + (tile.houses * tile.houseCost);
            if (tile.mortgaged) givingValue -= Math.floor(tile.price / 2);
        });

        let receivingValue = t.offerCash;
        t.offerProperties.forEach(idx => {
            const tile = this.board[idx];
            receivingValue += tile.price + (tile.houses * tile.houseCost);
            if (tile.mortgaged) receivingValue -= Math.floor(tile.price / 2);
        });

        let monopolyBonus = 0;
        if (diff === 'hard' || diff === 'medium') {
            t.offerProperties.forEach(idx => {
                const tile = this.board[idx];
                const groupTiles = this.board.filter(x => x.group === tile.group);
                const ownedByAI = groupTiles.filter(x => x.owner === aiPlayer.id).length;
                const inOffer = t.offerProperties.filter(x => this.board[x].group === tile.group).length;
                if (ownedByAI + inOffer === groupTiles.length) {
                    monopolyBonus += 400;
                }
            });

            t.requestProperties.forEach(idx => {
                const tile = this.board[idx];
                const groupTiles = this.board.filter(x => x.group === tile.group);
                const ownedByOpponent = groupTiles.filter(x => x.owner === t.proposerId).length;
                const inRequest = t.requestProperties.filter(x => this.board[x].group === tile.group).length;
                if (ownedByOpponent + inRequest === groupTiles.length) {
                    monopolyBonus -= 500;
                }
            });
        }

        const netScore = receivingValue + monopolyBonus - givingValue;
        
        let accepted = false;
        if (diff === 'easy' && netScore >= -100) accepted = true;
        else if (diff === 'medium' && netScore >= 0) accepted = true;
        else if (diff === 'hard' && netScore >= 100) accepted = true;

        if (accepted) {
            this.acceptTrade();
        } else {
            this.rejectTrade();
        }
    }

    aiHandleUpgrades(aiPlayer) {
        const diff = aiPlayer.aiDifficulty;
        if (diff === 'easy') return;

        const ownedGroups = new Set();
        this.board.forEach(tile => {
            if (tile.type === "property" && tile.owner === aiPlayer.id) {
                if (this.checkColorMonopoly(aiPlayer.id, tile.group)) {
                    ownedGroups.add(tile.group);
                }
            }
        });

        if (ownedGroups.size === 0) return;

        let cashBuffer = diff === 'hard' ? 150 : 300;

        ownedGroups.forEach(group => {
            const groupTiles = this.board.filter(t => t.group === group);
            let attempts = 0;
            while (aiPlayer.money - groupTiles[0].houseCost >= cashBuffer && attempts < 10) {
                attempts++;
                groupTiles.sort((a,b) => a.houses - b.houses);
                const targetTile = groupTiles[0];
                
                if (targetTile.houses < 5 && !targetTile.mortgaged) {
                    const success = this.buildHouse(aiPlayer, targetTile);
                    if (!success) break;
                } else {
                    break;
                }
            }
        });
    }

    aiResolveDebt(aiPlayer, creditor) {
        this.addLog(`الذكاء الاصطناعي ${aiPlayer.name} يحاول تصفية أصوله لتسديد ديونه المتراكمة.`, "system");

        const ownedProperties = this.board.filter(t => t.owner === aiPlayer.id && t.houses > 0);
        ownedProperties.sort((a,b) => b.houseCost - a.houseCost);

        for (let tile of ownedProperties) {
            while (tile.houses > 0 && aiPlayer.money < 0) {
                this.sellHouse(aiPlayer, tile);
            }
            if (aiPlayer.money >= 0) break;
        }

        if (aiPlayer.money >= 0) {
            this.addLog(`تمت تسوية الديون بنجاح لدى ${aiPlayer.name}.`, "system");
            return;
        }

        const mortgagable = this.board.filter(t => t.owner === aiPlayer.id && !t.mortgaged && t.houses === 0);
        mortgagable.sort((a,b) => a.price - b.price);

        for (let tile of mortgagable) {
            this.mortgageTile(aiPlayer, tile);
            if (aiPlayer.money >= 0) break;
        }

        if (aiPlayer.money >= 0) {
            this.addLog(`تمت تسوية الديون بنجاح لدى ${aiPlayer.name} بعد الرهن.`, "system");
            return;
        }

        this.declareBankruptcy(aiPlayer.id);
    }
}

// Attach globally
window.GazaGameInstance = new GazaGame();
