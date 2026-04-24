class PetModule {
    constructor() {
        this.pet = null;
        this.defaultPet = {
            name: '小白',
            type: 'cat',
            level: 1,
            experience: 0,
            hunger: 80,
            mood: 90,
            health: 100,
            lastUpdate: new Date().toISOString(),
            avatar: '🐱'
        };
    }

    async init() {
        await db.init();
        await this.loadPet();
        this.bindEvents();
        this.startAutoUpdate();
    }

    async loadPet() {
        try {
            const pets = await db.readAll('pets');
            if (pets.length > 0) {
                this.pet = pets[0];
            } else {
                this.pet = { ...this.defaultPet };
                await db.create('pets', this.pet);
            }
            
            this.updatePetStats();
            this.renderPet();
        } catch (error) {
            console.error('Failed to load pet:', error);
            this.pet = { ...this.defaultPet };
            this.updatePetStats();
            this.renderPet();
        }
    }

    renderPet() {
        if (!this.pet) return;

        const petAvatar = document.getElementById('petAvatar');
        const petName = document.getElementById('petName');
        const petLevel = document.getElementById('petLevel');
        const hungerBar = document.getElementById('hungerBar');
        const hungerValue = document.getElementById('hungerValue');
        const moodBar = document.getElementById('moodBar');
        const moodValue = document.getElementById('moodValue');
        const healthBar = document.getElementById('healthBar');
        const healthValue = document.getElementById('healthValue');

        if (petAvatar) petAvatar.textContent = this.getPetAvatar();
        if (petName) petName.textContent = this.pet.name;
        if (petLevel) petLevel.textContent = this.pet.level;
        
        if (hungerBar) hungerBar.style.width = `${this.pet.hunger}%`;
        if (hungerValue) hungerValue.textContent = this.pet.hunger;
        
        if (moodBar) moodBar.style.width = `${this.pet.mood}%`;
        if (moodValue) moodValue.textContent = this.pet.mood;
        
        if (healthBar) healthBar.style.width = `${this.pet.health}%`;
        if (healthValue) healthValue.textContent = this.pet.health;

        this.updateBarColors();
    }

    getPetAvatar() {
        if (!this.pet) return '🐱';
        
        const petAvatars = {
            'cat': ['🐱', '😺', '😸', '🐈'],
            'dog': ['🐶', '🐕', '🦮', '🐕‍🦺'],
            'rabbit': ['🐰', '🐇'],
            'hamster': ['🐹'],
            'bird': ['🐦', '🦜', '🦢']
        };

        const avatars = petAvatars[this.pet.type] || petAvatars['cat'];
        const index = Math.min(Math.floor(this.pet.level / 5), avatars.length - 1);
        
        return avatars[index];
    }

    updateBarColors() {
        const hungerBar = document.getElementById('hungerBar');
        const moodBar = document.getElementById('moodBar');
        const healthBar = document.getElementById('healthBar');

        if (hungerBar) {
            if (this.pet.hunger <= 30) {
                hungerBar.style.background = '#e74c3c';
            } else if (this.pet.hunger <= 60) {
                hungerBar.style.background = '#f39c12';
            } else {
                hungerBar.style.background = '#2ecc71';
            }
        }

        if (moodBar) {
            if (this.pet.mood <= 30) {
                moodBar.style.background = '#e74c3c';
            } else if (this.pet.mood <= 60) {
                moodBar.style.background = '#f39c12';
            } else {
                moodBar.style.background = '#2ecc71';
            }
        }

        if (healthBar) {
            if (this.pet.health <= 30) {
                healthBar.style.background = '#e74c3c';
            } else if (this.pet.health <= 60) {
                healthBar.style.background = '#f39c12';
            } else {
                healthBar.style.background = '#2ecc71';
            }
        }
    }

    async feedPet() {
        if (!this.pet) return;

        if (this.pet.hunger >= 100) {
            alert('宠物已经吃饱了！');
            return;
        }

        const feedAmount = Math.min(20, 100 - this.pet.hunger);
        this.pet.hunger += feedAmount;
        this.pet.mood = Math.min(100, this.pet.mood + 5);
        this.addExperience(10);

        await this.savePet();
        this.renderPet();
        this.showPetReaction('feed');
    }

    async playWithPet() {
        if (!this.pet) return;

        if (this.pet.hunger <= 10) {
            alert('宠物太饿了，先喂它吃点东西吧！');
            return;
        }

        this.pet.mood = Math.min(100, this.pet.mood + 15);
        this.pet.hunger = Math.max(0, this.pet.hunger - 10);
        this.addExperience(20);

        await this.savePet();
        this.renderPet();
        this.showPetReaction('play');
    }

    async cleanPet() {
        if (!this.pet) return;

        this.pet.health = Math.min(100, this.pet.health + 10);
        this.pet.mood = Math.min(100, this.pet.mood + 5);
        this.addExperience(15);

        await this.savePet();
        this.renderPet();
        this.showPetReaction('clean');
    }

    async renamePet() {
        if (!this.pet) return;

        const newName = prompt('请输入新的宠物名称：', this.pet.name);
        if (newName && newName.trim()) {
            this.pet.name = newName.trim();
            await this.savePet();
            this.renderPet();
        }
    }

    addExperience(amount) {
        if (!this.pet) return;

        this.pet.experience += amount;
        
        const expNeeded = this.pet.level * 100;
        if (this.pet.experience >= expNeeded) {
            this.pet.experience -= expNeeded;
            this.pet.level++;
            
            this.pet.hunger = Math.min(100, this.pet.hunger + 20);
            this.pet.mood = Math.min(100, this.pet.mood + 20);
            this.pet.health = Math.min(100, this.pet.health + 20);

            alert(`🎉 恭喜！${this.pet.name} 升级了！现在是 ${this.pet.level} 级！`);
        }
    }

    updatePetStats() {
        if (!this.pet) return;

        const now = new Date();
        const lastUpdate = new Date(this.pet.lastUpdate);
        const hoursPassed = (now - lastUpdate) / (1000 * 60 * 60);

        if (hoursPassed >= 1) {
            const hourlyHungerDecrease = 5;
            const hourlyMoodDecrease = 3;
            const totalDecrease = Math.floor(hoursPassed);

            this.pet.hunger = Math.max(0, this.pet.hunger - (hourlyHungerDecrease * totalDecrease));
            this.pet.mood = Math.max(0, this.pet.mood - (hourlyMoodDecrease * totalDecrease));

            if (this.pet.hunger <= 0 || this.pet.mood <= 0) {
                this.pet.health = Math.max(0, this.pet.health - 10);
            }

            this.pet.lastUpdate = now.toISOString();
        }
    }

    startAutoUpdate() {
        setInterval(() => {
            this.updatePetStats();
            this.savePet();
            this.renderPet();
        }, 60000);
    }

    async savePet() {
        if (!this.pet) return;

        try {
            const pets = await db.readAll('pets');
            if (pets.length > 0) {
                await db.update('pets', pets[0].id, this.pet);
            } else {
                await db.create('pets', this.pet);
            }
        } catch (error) {
            console.error('Failed to save pet:', error);
        }
    }

    showPetReaction(action) {
        const petAvatar = document.getElementById('petAvatar');
        if (!petAvatar) return;

        const reactions = {
            'feed': ['😋', '🤤', 'yum!'],
            'play': ['😄', '🥰', 'woohoo!'],
            'clean': ['🛁', '✨', 'so fresh!']
        };

        const reaction = reactions[action] || ['😊'];
        const randomReaction = reaction[Math.floor(Math.random() * reaction.length)];

        const originalEmoji = petAvatar.textContent;
        petAvatar.textContent = randomReaction;

        setTimeout(() => {
            petAvatar.textContent = originalEmoji;
        }, 1000);
    }

    bindEvents() {
        const quickAction = document.querySelector('.quick-action-card[data-module="pet"]');
        if (quickAction) {
            quickAction.addEventListener('click', () => {
                switchModule('pet');
            });
        }
    }
}

const petModule = new PetModule();
