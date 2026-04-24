class WishpoolModule {
    constructor() {
        this.wishes = [];
        this.currentEditId = null;
    }

    async init() {
        await db.init();
        await this.loadWishes();
        this.bindEvents();
    }

    async loadWishes() {
        try {
            this.wishes = await db.readAll('wishes');
            this.renderWishes();
        } catch (error) {
            console.error('Failed to load wishes:', error);
        }
    }

    renderWishes() {
        const listContainer = document.getElementById('wishpoolList');
        
        if (this.wishes.length === 0) {
            listContainer.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">🎋</div>
                    <div class="empty-text">暂无愿望</div>
                    <div class="empty-hint">点击上方按钮许下你的愿望</div>
                </div>
            `;
            return;
        }

        const sortedWishes = [...this.wishes].sort((a, b) => 
            new Date(b.createdAt) - new Date(a.createdAt)
        );

        listContainer.innerHTML = sortedWishes.map(wish => {
            const userGender = localStorage.getItem('userGender');
            const isOwnWish = wish.user === userGender;
            const wishStatus = wish.status || 'pending';

            return `
                <div class="wish-item ${isOwnWish ? 'wish-own' : 'wish-partner'} ${wishStatus === 'granted' ? 'wish-granted' : ''}">
                    <div class="wish-info">
                        <div class="wish-title">
                            <span style="font-size: 1.2rem; margin-right: 8px;">${wishStatus === 'granted' ? '✨' : '🎋'}</span>
                            ${this.escapeHtml(wish.title)}
                            ${isOwnWish ? '<span style="font-size: 0.8rem; color: #1976d2; margin-left: 10px;">(我的愿望)</span>' : '<span style="font-size: 0.8rem; color: #e74c3c; margin-left: 10px;">(对方的愿望)</span>'}
                        </div>
                        <div class="wish-date">
                            ${this.formatDate(wish.date || wish.createdAt)}
                            ${wish.description ? `<br>详细描述: ${this.escapeHtml(wish.description)}` : ''}
                            ${wish.category ? `<br>分类: ${this.getCategoryName(wish.category)}` : ''}
                            <br>状态: <span style="font-weight: bold; color: ${wishStatus === 'granted' ? '#2ecc71' : '#f39c12'};">
                                ${wishStatus === 'granted' ? '已实现 🎉' : '待实现'}
                            </span>
                        </div>
                    </div>
                    <div class="wish-actions">
                        ${!isOwnWish && wishStatus !== 'granted' ? `
                            <button class="action-btn edit-btn" onclick="wishpoolModule.grantWish(${wish.id})">✨ 帮她实现</button>
                        ` : ''}
                        ${isOwnWish ? `
                            <button class="action-btn edit-btn" onclick="wishpoolModule.editWish(${wish.id})">编辑</button>
                            <button class="action-btn delete-btn" onclick="wishpoolModule.deleteWish(${wish.id})">删除</button>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');
    }

    showAddModal() {
        this.currentEditId = null;
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.getElementById('modalBody');
        const modalConfirm = document.getElementById('modalConfirm');

        modalTitle.textContent = '许个愿望';
        modalBody.innerHTML = this.getFormHtml();
        modalConfirm.onclick = () => this.saveWish();

        openModal();
    }

    async editWish(id) {
        const wish = await db.read('wishes', id);
        if (!wish) return;

        this.currentEditId = id;
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.getElementById('modalBody');
        const modalConfirm = document.getElementById('modalConfirm');

        modalTitle.textContent = '编辑愿望';
        modalBody.innerHTML = this.getFormHtml(wish);
        modalConfirm.onclick = () => this.saveWish();

        openModal();
    }

    async saveWish() {
        const title = document.getElementById('wishTitle').value.trim();
        const description = document.getElementById('wishDescription').value.trim();
        const category = document.getElementById('wishCategory').value;
        const priority = document.getElementById('wishPriority').value;
        const userGender = localStorage.getItem('userGender');

        if (!title) {
            alert('请输入愿望标题');
            return;
        }

        const wishData = {
            title,
            description,
            category,
            priority,
            user: userGender,
            date: new Date().toISOString().split('T')[0],
            status: 'pending'
        };

        try {
            if (this.currentEditId) {
                await db.update('wishes', this.currentEditId, wishData);
            } else {
                await db.create('wishes', wishData);
            }

            await this.loadWishes();
            closeModal();
        } catch (error) {
            console.error('Failed to save wish:', error);
            alert('保存失败，请重试');
        }
    }

    async grantWish(id) {
        if (!confirm('确定要帮对方实现这个愿望吗？这会让愿望标记为已实现状态！')) return;

        try {
            await db.update('wishes', id, { 
                status: 'granted', 
                grantedAt: new Date().toISOString() 
            });
            await this.loadWishes();
            alert('太棒了！你帮对方实现了愿望！🎉');
        } catch (error) {
            console.error('Failed to grant wish:', error);
            alert('操作失败，请重试');
        }
    }

    async deleteWish(id) {
        if (!confirm('确定要删除这个愿望吗？')) return;

        try {
            await db.delete('wishes', id);
            await this.loadWishes();
        } catch (error) {
            console.error('Failed to delete wish:', error);
            alert('删除失败，请重试');
        }
    }

    getFormHtml(wish = null) {
        return `
            <div class="form-group">
                <label for="wishTitle">愿望标题</label>
                <input type="text" id="wishTitle" placeholder="例如：想要一束玫瑰花、想去看电影等" 
                    value="${wish ? this.escapeHtml(wish.title) : ''}" required>
            </div>
            <div class="form-group">
                <label for="wishDescription">详细描述（可选）</label>
                <textarea id="wishDescription" placeholder="添加更多细节，帮助对方更好地理解你的愿望...">${wish ? this.escapeHtml(wish.description || '') : ''}</textarea>
            </div>
            <div class="form-group">
                <label for="wishCategory">愿望分类</label>
                <select id="wishCategory">
                    <option value="gift" ${wish && wish.category === 'gift' ? 'selected' : ''}>🎁 礼物</option>
                    <option value="date" ${wish && wish.category === 'date' ? 'selected' : ''}>💑 约会</option>
                    <option value="trip" ${wish && wish.category === 'trip' ? 'selected' : ''}>✈️ 旅行</option>
                    <option value="food" ${wish && wish.category === 'food' ? 'selected' : ''}>🍜 美食</option>
                    <option value="experience" ${wish && wish.category === 'experience' ? 'selected' : ''}>🎯 体验</option>
                    <option value="other" ${!wish || wish.category === 'other' ? 'selected' : ''}>💫 其他</option>
                </select>
            </div>
            <div class="form-group">
                <label for="wishPriority">愿望优先级</label>
                <select id="wishPriority">
                    <option value="low" ${wish && wish.priority === 'low' ? 'selected' : ''}>🌟 一般</option>
                    <option value="medium" ${!wish || wish.priority === 'medium' ? 'selected' : ''}>🌟🌟 比较想</option>
                    <option value="high" ${wish && wish.priority === 'high' ? 'selected' : ''}>🌟🌟🌟 非常想</option>
                </select>
            </div>
        `;
    }

    getCategoryName(category) {
        const categories = {
            'gift': '🎁 礼物',
            'date': '💑 约会',
            'trip': '✈️ 旅行',
            'food': '🍜 美食',
            'experience': '🎯 体验',
            'other': '💫 其他'
        };
        return categories[category] || '💫 其他';
    }

    bindEvents() {
        const quickAction = document.querySelector('.quick-action-card[data-module="wishpool"]');
        if (quickAction) {
            quickAction.addEventListener('click', () => {
                switchModule('wishpool');
            });
        }
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    formatDate(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long'
        });
    }
}

const wishpoolModule = new WishpoolModule();
