class App {
    constructor() {
        this.currentModule = 'home';
        this.userGender = localStorage.getItem('userGender') || null;
    }

    async init() {
        this.checkLogin();
        this.applyTheme();
        this.bindNavigationEvents();
        this.initModules();
    }

    checkLogin() {
        if (!this.userGender) {
            const currentPath = window.location.pathname;
            if (!currentPath.includes('login.html')) {
                window.location.href = 'login.html';
            }
        } else {
            this.updateUserInfo();
        }
    }

    applyTheme() {
        const themeLink = document.getElementById('theme-link');
        if (!themeLink) return;

        if (this.userGender === 'female') {
            themeLink.href = 'css/themes/female.css';
        } else if (this.userGender === 'male') {
            themeLink.href = 'css/themes/male.css';
        } else {
            themeLink.href = 'css/themes/default.css';
        }
    }

    updateUserInfo() {
        const userAvatar = document.getElementById('userAvatar');
        const userName = document.getElementById('userName');
        const userGreeting = document.getElementById('userGreeting');
        const partnerAvatar = document.getElementById('partnerAvatar');
        const partnerName = document.getElementById('partnerName');

        const currentHour = new Date().getHours();
        let greeting = '欢迎回来';
        if (currentHour < 6) {
            greeting = '夜深了';
        } else if (currentHour < 9) {
            greeting = '早上好';
        } else if (currentHour < 12) {
            greeting = '上午好';
        } else if (currentHour < 14) {
            greeting = '中午好';
        } else if (currentHour < 18) {
            greeting = '下午好';
        } else if (currentHour < 22) {
            greeting = '晚上好';
        } else {
            greeting = '夜深了';
        }

        if (this.userGender === 'female') {
            if (userAvatar) userAvatar.textContent = '👧';
            if (userName) userName.textContent = '她';
            if (partnerAvatar) partnerAvatar.textContent = '👦';
            if (partnerName) partnerName.textContent = '他';
        } else if (this.userGender === 'male') {
            if (userAvatar) userAvatar.textContent = '👦';
            if (userName) userName.textContent = '他';
            if (partnerAvatar) partnerAvatar.textContent = '👧';
            if (partnerName) partnerName.textContent = '她';
        }

        if (userGreeting) userGreeting.textContent = greeting;
    }

    bindNavigationEvents() {
        const navItems = document.querySelectorAll('.nav-item[data-module]');
        navItems.forEach(item => {
            item.addEventListener('click', () => {
                const module = item.dataset.module;
                this.switchToModule(module);
            });
        });
    }

    switchToModule(moduleName) {
        const navItems = document.querySelectorAll('.nav-item[data-module]');
        navItems.forEach(item => {
            item.classList.remove('active');
            if (item.dataset.module === moduleName) {
                item.classList.add('active');
            }
        });

        const modules = document.querySelectorAll('.module-container');
        modules.forEach(module => {
            module.style.display = 'none';
        });

        const targetModule = document.getElementById(`${moduleName}-module`);
        if (targetModule) {
            targetModule.style.display = 'block';
        }

        this.currentModule = moduleName;
    }

    async initModules() {
        try {
            await db.init();
            await walletModule.init();
            await alarmModule.init();
            await wishpoolModule.init();
            await opinionboxModule.init();
            await petModule.init();
        } catch (error) {
            console.error('Failed to initialize modules:', error);
        }
    }
}

const app = new App();

function switchModule(moduleName) {
    app.switchToModule(moduleName);
}

function openModal() {
    const modal = document.getElementById('modal');
    if (modal) {
        modal.classList.add('show');
    }
}

function closeModal() {
    const modal = document.getElementById('modal');
    if (modal) {
        modal.classList.remove('show');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    app.init();
});

window.addEventListener('click', (event) => {
    const modal = document.getElementById('modal');
    if (event.target === modal) {
        closeModal();
    }
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        closeModal();
    }
});
